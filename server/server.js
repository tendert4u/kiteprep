// Zero-dependency Node server: serves the site and (optionally) creates real Stripe Checkout Sessions.
// Usage:  node server/server.js            -> demo mode (payments simulated in the browser)
//         STRIPE_SECRET_KEY=sk_test_... STRIPE_PRICE_SOLO_MONTHLY=price_... node server/server.js
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const PORT = process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8' };
// Map plan choices to Stripe Price IDs (create these in the Stripe dashboard).
const PRICE = (tier, cycle) => process.env[`STRIPE_PRICE_${tier.toUpperCase()}_${cycle.toUpperCase()}`];

async function checkout(req, res) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ demo: true })); }
  let body = ''; for await (const c of req) body += c; const o = JSON.parse(body || '{}');
  const price = PRICE(o.tier || 'solo', o.cycle || 'monthly'); if (!price) { res.writeHead(400); return res.end('Missing Stripe price for plan'); }
  const origin = `http://${req.headers.host}`;
  const form = new URLSearchParams({ mode: 'subscription', 'line_items[0][price]': price, 'line_items[0][quantity]': '1', success_url: `${origin}/app.html#/parent/billing?paid=1`, cancel_url: `${origin}/app.html#/parent/billing`, 'subscription_data[trial_period_days]': '7', allow_promotion_codes: 'true' });
  if (o.tier === 'family' && o.extraSeats > 0 && process.env[`STRIPE_PRICE_SIBLING_${(o.cycle || 'monthly').toUpperCase()}`]) { form.set('line_items[1][price]', process.env[`STRIPE_PRICE_SIBLING_${o.cycle.toUpperCase()}`]); form.set('line_items[1][quantity]', String(o.extraSeats)); }
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
  const j = await r.json(); res.writeHead(r.ok ? 200 : 502, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r.ok ? { url: j.url } : { error: j.error?.message }));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/checkout' && req.method === 'POST') return await checkout(req, res);
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, ''); if (p.endsWith('/')) p += 'index.html';
    const file = join(ROOT, p); if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(data);
  } catch (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
}).listen(PORT, () => console.log(`Studywise running at http://localhost:${PORT}  (${process.env.STRIPE_SECRET_KEY ? 'Stripe live checkout' : 'demo payments'})`));
