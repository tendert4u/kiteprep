// Creates (or updates) the Studywise products and prices in Stripe from assets/js/pricing.js.
// Safe to run repeatedly: prices are matched by lookup key; a changed amount creates a new price and moves the key to it.
//   STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup
import { PLANS, SIBLING, ADDONS, lookupKey, pence } from '../assets/js/pricing.js';
import { stripe, stripeEnabled } from '../server/stripe.js';

if (!stripeEnabled()) { console.error('Set STRIPE_SECRET_KEY first (use a test key: sk_test_…).'); process.exit(1); }
const CURRENCY = 'gbp';
const wanted = [];
for (const [tier, p] of Object.entries(PLANS)) for (const cycle of ['monthly', 'yearly']) wanted.push({ product: `studywise_${tier}`, name: `Studywise ${p.name} plan`, desc: p.blurb, key: lookupKey.plan(tier, cycle), amount: pence(p[cycle]), interval: cycle === 'yearly' ? 'year' : 'month' });
for (const cycle of ['monthly', 'yearly']) wanted.push({ product: 'studywise_sibling', name: 'Studywise extra sibling', desc: 'An extra child place on the Family plan', key: lookupKey.sibling(cycle), amount: pence(SIBLING[cycle]), interval: cycle === 'yearly' ? 'year' : 'month' });
for (const a of ADDONS) {
  if (a.per === 'month') for (const cycle of ['monthly', 'yearly']) wanted.push({ product: `studywise_addon_${a.id}`, name: a.name, desc: a.detail, key: lookupKey.addon(a.id, cycle), amount: pence(a.price * (cycle === 'yearly' ? 12 : 1)), interval: cycle === 'yearly' ? 'year' : 'month' });
  else wanted.push({ product: `studywise_addon_${a.id}`, name: a.name, desc: a.detail, key: lookupKey.addon(a.id), amount: pence(a.price), interval: null });
}

const products = new Map();
async function product(w) {
  if (products.has(w.product)) return products.get(w.product);
  let p; try { p = await stripe('GET', `products/${w.product}`); } catch (e) { if (e.status !== 404) throw e; }
  if (!p) p = await stripe('POST', 'products', { id: w.product, name: w.name, description: w.desc, metadata: { app: 'studywise' } });
  else if (p.name !== w.name || !p.active) p = await stripe('POST', `products/${w.product}`, { name: w.name, description: w.desc, active: true });
  products.set(w.product, p.id); return p.id;
}
for (const w of wanted) {
  const pid = await product(w);
  const ex = (await stripe('GET', 'prices', { lookup_keys: [w.key], limit: 1 })).data[0];
  const same = ex && ex.unit_amount === w.amount && ex.currency === CURRENCY && (ex.recurring?.interval || null) === w.interval && ex.product === pid && ex.active;
  if (same) { console.log(`✓ ${w.key.padEnd(36)} £${(w.amount / 100).toFixed(2)} ${w.interval ? '/' + w.interval : 'one-off'} (exists)`); continue; }
  await stripe('POST', 'prices', { product: pid, currency: CURRENCY, unit_amount: w.amount, lookup_key: w.key, transfer_lookup_key: true, ...(w.interval ? { recurring: { interval: w.interval } } : {}), metadata: { app: 'studywise' } });
  if (ex) await stripe('POST', `prices/${ex.id}`, { active: false });
  console.log(`+ ${w.key.padEnd(36)} £${(w.amount / 100).toFixed(2)} ${w.interval ? '/' + w.interval : 'one-off'} (created)`);
}
console.log(`\nDone: ${wanted.length} prices. Next: in the Stripe dashboard turn on the payment methods you want (cards, Apple Pay, Google Pay, PayPal, Bacs Direct Debit, Klarna) and configure the customer portal.`);

// Customer portal: lets parents update their card, download invoices and cancel (at period end).
const portal = (await stripe('GET', 'billing_portal/configurations', { is_default: true, limit: 1 })).data[0];
const portalCfg = { business_profile: { headline: 'Studywise — manage your plan, payment details and invoices' },
  features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, customer_update: { enabled: true, allowed_updates: ['email', 'address', 'name'] },
    subscription_cancel: { enabled: true, mode: 'at_period_end', cancellation_reason: { enabled: true, options: ['too_expensive', 'missing_features', 'switched_service', 'unused', 'other'] } } } };
if (portal) { await stripe('POST', `billing_portal/configurations/${portal.id}`, portalCfg); console.log('✓ Customer portal updated'); }
else { await stripe('POST', 'billing_portal/configurations', portalCfg); console.log('+ Customer portal configured'); }
