// Minimal Stripe client (fetch + form encoding) — no SDK dependency.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PLANS, ADDONS, lookupKey } from '../assets/js/pricing.js';

const API = () => process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const KEY = () => process.env.STRIPE_SECRET_KEY;
export const stripeEnabled = () => !!KEY();

/** Flatten nested objects/arrays into Stripe's form encoding: a[b][0][c]=x */
export function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out); else out.append(key, String(v));
  }
  return out;
}
export async function stripe(method, path, params) {
  const url = new URL(API() + '/v1/' + path);
  const opt = { method, headers: { Authorization: `Bearer ${KEY()}`, 'Stripe-Version': '2024-06-20' } };
  if (params && method === 'GET') { for (const [k, v] of form(params)) url.searchParams.append(k, v); }
  else if (params) { opt.body = form(params); opt.headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
  const r = await fetch(url, opt); const j = await r.json();
  if (!r.ok) { const e = new Error(j.error?.message || `Stripe error ${r.status}`); e.status = r.status; e.stripe = j.error; throw e; }
  return j;
}

/** Resolve lookup keys → price objects (cached for 10 minutes). */
let cache = { at: 0, map: new Map() };
export async function prices(keys) {
  if (Date.now() - cache.at > 600e3) cache = { at: Date.now(), map: new Map() };
  const missing = keys.filter(k => !cache.map.has(k));
  for (let i = 0; i < missing.length; i += 10) {
    const chunk = missing.slice(i, i + 10); const r = await stripe('GET', 'prices', { active: true, limit: 100, lookup_keys: chunk });
    for (const p of r.data) cache.map.set(p.lookup_key, p);
  }
  const out = {}; for (const k of keys) { if (!cache.map.has(k)) throw new Error(`Stripe price "${k}" not found. Run: npm run stripe:setup`); out[k] = cache.map.get(k); }
  return out;
}

/** The line items for a plan choice. */
export function wantedItems({ tier, cycle, extraSeats = 0, addOns = [] }) {
  if (!PLANS[tier] || !['monthly', 'yearly'].includes(cycle)) throw Object.assign(new Error('Unknown plan'), { status: 400 });
  const recurring = [{ key: lookupKey.plan(tier, cycle), quantity: 1 }];
  if (tier === 'family' && extraSeats > 0) recurring.push({ key: lookupKey.sibling(cycle), quantity: Math.min(extraSeats, 4) });
  const oneOff = [];
  // "coming soon" add-ons (ready: false) are never charged
  for (const id of addOns) { const a = ADDONS.find(x => x.id === id); if (!a || !a.ready) continue; (a.per === 'month' ? recurring : oneOff).push({ key: lookupKey.addon(id, cycle), quantity: 1 }); }
  return { recurring, oneOff };
}

/** Read our plan back out of a Stripe subscription. */
export function planFromSubscription(sub) {
  const items = sub.items.data; const key = it => it.price.lookup_key || '';
  const planItem = items.find(it => /^studywise_(solo|family)_(monthly|yearly)$/.test(key(it)));
  const [, tier, cycle] = planItem ? key(planItem).match(/^studywise_(solo|family)_(monthly|yearly)$/) : [null, 'solo', 'monthly'];
  const sib = items.find(it => key(it).startsWith('studywise_sibling_'));
  const addOns = items.map(key).filter(k => k.startsWith('studywise_addon_')).map(k => k.replace(/^studywise_addon_/, '').replace(/_(monthly|yearly)$/, ''));
  const status = sub.status === 'canceled' || sub.status === 'incomplete_expired' ? 'cancelled' : sub.cancel_at_period_end ? 'cancelling' : ['past_due', 'unpaid'].includes(sub.status) ? 'past_due' : sub.status === 'incomplete' ? 'incomplete' : 'active';
  const periodEnd = (sub.current_period_end || planItem?.current_period_end || 0) * 1000;
  return { tier, cycle, extraSeats: sib ? sib.quantity : 0, addOns, status, renews: periodEnd || null, cancelAt: sub.cancel_at_period_end ? periodEnd : (sub.canceled_at ? sub.canceled_at * 1000 : null), trialEnds: sub.trial_end ? sub.trial_end * 1000 : null };
}

/** Verify a webhook's Stripe-Signature header (t=…,v1=…) against the endpoint secret. */
export function verifyWebhook(raw, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')).filter(p => p.length === 2).map(([k, v]) => [k, v]));
  const sigs = header.split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  const t = +parts.t; if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  return sigs.some(s => s.length === expected.length && timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
export function signWebhook(raw, secret, t = Math.floor(Date.now() / 1000)) { return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}`; }
