// End-to-end API test: real server + real SQLite (in memory) + a fake Stripe API that records every call.
import http from 'node:http';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { signWebhook } from '../server/stripe.js';

/* ---------- fake Stripe ---------- */
const calls = []; const subs = {}; let n = 0;
const priceFor = key => ({ id: 'price_' + key, lookup_key: key, unit_amount: 100, currency: 'gbp', recurring: /_(monthly|yearly)$/.test(key) ? { interval: key.endsWith('yearly') ? 'year' : 'month' } : null });
const stripeSrv = http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c; const url = new URL(req.url, 'http://x'); const p = new URLSearchParams(req.method === 'GET' ? url.search : body);
  calls.push({ method: req.method, path: url.pathname, params: p, auth: req.headers.authorization });
  const send = o => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  const path = url.pathname.replace('/v1/', '');
  if (path === 'prices') return send({ data: p.getAll('lookup_keys[]').concat(p.getAll('lookup_keys[0]'), p.getAll('lookup_keys[1]'), p.getAll('lookup_keys[2]'), p.getAll('lookup_keys[3]'), p.getAll('lookup_keys[4]')).filter(Boolean).map(priceFor) });
  if (path === 'customers') return send({ id: 'cus_' + (++n) });
  if (path === 'checkout/sessions' && req.method === 'POST') {
    const sid = 'cs_test_' + (++n); const subId = 'sub_' + n; const items = [];
    for (let i = 0; p.has(`line_items[${i}][price]`); i++) { const pr = p.get(`line_items[${i}][price]`).replace('price_', ''); if (/_(monthly|yearly)$/.test(pr)) items.push({ id: 'si_' + (++n), quantity: +p.get(`line_items[${i}][quantity]`), price: priceFor(pr) }); }
    subs[subId] = { id: subId, status: 'trialing', cancel_at_period_end: false, current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400, trial_end: null, items: { data: items }, default_payment_method: { type: 'card', card: { brand: 'visa', last4: '4242' } }, _ref: p.get('client_reference_id'), _customer: p.get('customer') };
    subs[sid] = subId; return send({ id: sid, url: 'https://checkout.stripe.com/c/pay/' + sid });
  }
  if (path.startsWith('checkout/sessions/')) { const sid = path.split('/')[2]; const sub = subs[subs[sid]]; return send({ id: sid, client_reference_id: sub._ref, customer: sub._customer, subscription: sub.id }); }
  if (path.startsWith('subscriptions/')) {
    const sub = subs[path.split('/')[1]];
    if (req.method === 'POST') {
      if (p.has('cancel_at_period_end')) sub.cancel_at_period_end = p.get('cancel_at_period_end') === 'true';
      if (p.has('items[0][id]') || p.has('items[0][price]')) { const keep = []; for (let i = 0; p.has(`items[${i}][id]`) || p.has(`items[${i}][price]`); i++) { const id = p.get(`items[${i}][id]`); if (p.get(`items[${i}][deleted]`) === 'true') continue; if (id) { const it = sub.items.data.find(x => x.id === id); it.quantity = +p.get(`items[${i}][quantity]`); keep.push(it); } else keep.push({ id: 'si_' + (++n), quantity: +p.get(`items[${i}][quantity]`), price: priceFor(p.get(`items[${i}][price]`).replace('price_', '')) }); } sub.items.data = keep; }
    }
    return send(sub);
  }
  if (path === 'invoices') return send({ data: [{ id: 'in_1', number: 'SW-0001', created: Math.floor(Date.now() / 1000), status: 'paid', amount_paid: 2499, amount_due: 2499, hosted_invoice_url: 'https://invoice.stripe.com/i/1', invoice_pdf: null, lines: { data: [{ description: '1 × KitePrep Solo plan' }] } }] });
  if (path === 'billing_portal/sessions') return send({ url: 'https://billing.stripe.com/p/session/test' });
  res.writeHead(404); res.end('{}');
});
await new Promise(r => stripeSrv.listen(0, r));
process.env.STRIPE_API_BASE = `http://127.0.0.1:${stripeSrv.address().port}`;
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
const WH = 'whsec_test';
/* ---------- fake Claude API ---------- */
const aiCalls = []; let aiReply = { hint: 'Which digit sits just to the right of the place you are rounding to?' };
const aiSrv = http.createServer(async (req, res) => { let body = ''; for await (const c of req) body += c; aiCalls.push({ path: req.url, headers: req.headers, body: JSON.parse(body || '{}') });
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: JSON.stringify(aiReply) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } })); });
await new Promise(r => aiSrv.listen(0, r)); process.env.ANTHROPIC_API_KEY = 'sk-ant-test'; process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${aiSrv.address().port}`;
const { createApp } = await import('../server/app.js');

/* ---------- app ---------- */
const D = openDb(':memory:');
const app = http.createServer(createApp(D, { webhookSecret: WH, publicUrl: 'http://localhost:9999' }));
await new Promise(r => app.listen(0, r)); const BASE = `http://127.0.0.1:${app.address().port}`;
function client() {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    // one retry if a kept-alive connection was closed by the server while idle (a known keep-alive race, not an app error)
    const go = () => fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', 'X-Studywise': '1', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body) });
    let r; try { r = await go(); } catch (e) { if (e.cause?.code !== 'ECONNRESET') throw e; r = await go(); }
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    let j = null; try { j = await r.json(); } catch { /* */ } return { status: r.status, body: j };
  };
}
let passed = 0; const ok = (cond, msg) => { assert.ok(cond, msg); passed++; console.log('  ✓ ' + msg); };
const childDoc = (id, name, exams = ['kent'], year = 5) => ({ id, name, year, exams, avatar: '🦊', progress: {}, log: [], homework: [], certificates: [], mocks: [], coins: 0 });

const A = client(), B = client();
ok((await A('GET', '/api/health')).body.stripe === true, 'health reports Stripe enabled');
ok((await A('GET', '/api/me')).status === 401, 'not signed in → 401');
let r = await A('POST', '/api/signup', { name: 'Ann Parent', email: 'Ann@Example.com', password: 'short' }); ok(r.status === 400, 'short password rejected');
r = await A('POST', '/api/signup', { name: 'Ann Parent', email: 'Ann@Example.com', password: 'correct-horse' }); ok(r.status === 201 && r.body.family.plan.status === 'trial', 'signup creates a family on a 7-day trial');
ok(r.body.family.plan.trialEnds > Date.now() + 2 * 864e5 && r.body.family.plan.trialEnds <= Date.now() + 3 * 864e5 && new Date(r.body.family.plan.trialEnds).getHours() === 0, 'free trial is 3 days, ending at midnight after day 3');
ok(r.body.user.email === 'ann@example.com', 'email is normalised');
ok((await B('POST', '/api/signup', { name: 'X', email: 'ann@example.com', password: 'correct-horse' })).status === 409, 'duplicate email → 409');
ok((await B('POST', '/api/login', { email: 'ann@example.com', password: 'wrong-pass' })).status === 401, 'wrong password → 401');
ok((await A('PUT', '/api/family', { rewardGoals: [] }, { 'X-Studywise': '' })).status === 403, 'missing CSRF header → 403');
ok(D.q('SELECT password_hash h FROM users').get().h.startsWith('scrypt$'), 'passwords stored as scrypt hashes');

ok((await A('PUT', '/api/children/c_maya123', { doc: childDoc('c_maya123', 'Maya') })).status === 200, 'child saved');
ok((await A('PUT', '/api/children/c_leo1234', { doc: childDoc('c_leo1234', 'Leo', ['universal'], 4) })).status === 402, 'second child blocked on Solo plan (402)');
r = await A('POST', '/api/billing/seats'); ok(r.body.family.plan.tier === 'family', 'adding a place during trial moves to Family');
ok((await A('PUT', '/api/children/c_leo1234', { doc: childDoc('c_leo1234', 'Leo', ['universal'], 4) })).status === 200, 'second child now allowed');
ok((await A('GET', '/api/me')).body.children.length === 2, 'children returned by /api/me');

// answers + cohort
const ans = Array.from({ length: 6 }, (_, i) => ({ id: 'a' + i, childId: 'c_maya123', topic: 'm-fractions', correct: i % 2 === 0, seconds: 30, at: Date.now() }));
ok((await A('POST', '/api/answers', { answers: ans })).body.saved === 6, 'answers stored');
ok((await A('POST', '/api/answers', { answers: ans })).body.saved === 0, 'answers are idempotent (client ids)');
r = await A('GET', '/api/cohort?childId=c_maya123'); ok(r.body.topics['m-fractions'].n === 1 && r.body.topics['m-fractions'].mean === 50, 'cohort stats computed from real answers');
await B('POST', '/api/signup', { name: 'Bo', email: 'bo@example.com', password: 'correct-horse' });
ok((await B('GET', '/api/cohort?childId=c_maya123')).status === 404, 'another family cannot read this child');
ok((await B('PUT', '/api/children/c_maya123', { doc: childDoc('c_maya123', 'Hijack') })).status === 404, 'another family cannot overwrite this child');
// Kite Club Studio: foundation check reports belong to the parent's account
{ const { buildAssessment } = await import('../assets/js/skills.js'); const As = buildAssessment({ subject: 'maths', year: 4, seed: 'abc123' });
  const q1 = As.sections[0].questions[0]; const rec = { subject: 'maths', year: 4, seed: 'abc123', childId: 'c_maya123', name: 'Maya', tutor: 'kai', birthMonth: 7, at: Date.now(),
    responses: { [q1.id]: q1.answer, 'not-a-question': '5', [As.sections[0].questions[1].id]: 'x'.repeat(500) }, timing: { facts: { used: 80, timedOut: false }, add: { used: 30, timedOut: false, ended: true }, bogus: { used: 9 } }, adult: { obs: ['fingers', '<script>'], writing: 'hello' } };
  const SR = client();
  ok((await SR('POST', '/api/skills/reports', rec)).status === 401, 'studio report: must be logged in to save');
  ok((await SR('GET', '/api/skills/reports')).status === 401, 'studio reports: must be logged in to list');
  r = await A('POST', '/api/skills/reports', rec); ok(r.status === 200 && r.body.report.id.startsWith('sr_') && r.body.report.childId === 'c_maya123', 'studio report saved to the account, linked to the child');
  const saved = r.body.report;
  ok(!('not-a-question' in saved.responses) && saved.responses[As.sections[0].questions[1].id].length === 80 && !saved.timing.bogus && saved.timing.add.ended === true && !('ended' in saved.timing.facts), 'only real question ids and parts are kept, answers are capped');
  ok(saved.adult.obs.join() === 'fingers' && saved.adult.writing === 'hello', 'parent notes are limited to known checklist items');
  { const V2 = buildAssessment({ subject: 'maths', year: 4, seed: 'abc124' }); const ch = V2.sections.flatMap(s => s.questions).filter(q => q.challenge).at(-1);
    const r2 = await A('POST', '/api/skills/reports', { ...rec, seed: 'abc124', v: 2, responses: { [ch.id]: ch.answer } });
    ok(r2.status === 200 && r2.body.report.v === 2 && r2.body.report.responses[ch.id] === ch.answer, 'a version 2 check keeps its version and its challenge answers');
    await A('DELETE', `/api/skills/reports/${r2.body.report.id}`); }
  ok((await A('POST', '/api/skills/reports', { ...rec, seed: '../x' })).status === 400 && (await A('POST', '/api/skills/reports', { ...rec, year: 6 })).status === 400, 'invalid seed or year 6 rejected');
  ok((await A('POST', '/api/skills/reports', { ...rec, childId: 'c_someone' })).status === 404, 'cannot link a report to another family\'s child');
  r = await A('POST', '/api/skills/reports', { ...rec, year: 3, subject: 'english', responses: {}, timing: {} }); ok(r.status === 200 && r.body.report.year === 3, 'a Year 3 check can be saved');
  ok((await A('DELETE', `/api/skills/reports/${r.body.report.id}`)).status === 200, 'and deleted');
  { const S = buildAssessment({ subject: 'maths', year: 6, seed: 'sats1', standard: 'sats' }); const q0 = S.sections[0].questions[0];
    r = await A('POST', '/api/skills/reports', { ...rec, year: 6, standard: 'sats', seed: 'sats1', responses: { [q0.id]: q0.answer, 'facts-1': '9' }, timing: { arithmetic: { used: 300, timedOut: false }, facts: { used: 1 } } });
    ok(r.status === 200 && r.body.report.standard === 'sats' && r.body.report.year === 6 && Object.keys(r.body.report.responses).join() === q0.id && Object.keys(r.body.report.timing).join() === 'arithmetic', 'a KS2 SATs standard check is saved with its standard, real question ids and sections only');
    ok((await A('POST', '/api/skills/reports', { ...rec, year: 2, standard: 'sats' })).status === 400, 'a KS2 check must be Year 3 to 6');
    const r4 = await A('POST', '/api/skills/reports', { ...rec, year: 4, standard: 'sats', seed: 'y4', responses: {}, timing: {} }); ok(r4.status === 200 && r4.body.report.year === 4 && r4.body.report.standard === 'sats', 'a Year 4 KS2 check can be saved');
    await A('DELETE', `/api/skills/reports/${r4.body.report.id}`);
    ok((await A('DELETE', `/api/skills/reports/${r.body.report.id}`)).status === 200, 'and the SATs report deleted'); }
  r = await A('GET', '/api/skills/reports'); ok(r.body.reports.length === 1 && r.body.reports[0].seed === 'abc123', 'parent lists their reports');
  ok((await B('GET', '/api/skills/reports')).body.reports.length === 0, 'another family sees none of them');
  ok((await B('DELETE', `/api/skills/reports/${saved.id}`)).status === 404, 'another family cannot delete them');
  ok((await A('GET', '/api/account/export')).body.skillsStudioReports.length === 1, 'studio reports are in the data export');
  ok((await A('DELETE', `/api/skills/reports/${saved.id}`)).status === 200 && (await A('GET', '/api/skills/reports')).body.reports.length === 0, 'parent can delete a report'); }
const today = new Date(); const dk = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
await A('PUT', '/api/children/c_maya123', { doc: { ...childDoc('c_maya123', 'Maya'), house: 'tide', ledger: [{ d: dk, r: 'Correct answers', c: 70, h: 7, n: 7 }] } });
r = await A('GET', '/api/houses'); ok(r.body.houses.length === 4 && r.body.houses.find(h => h.id === 'tide').points === 7 && r.body.houses.find(h => h.id === 'tide').active === 1, 'house standings: this week\'s points per house, anonymous');
ok((await A('POST', '/api/mocks', { id: 'mock1', childId: 'c_maya123', exam: 'kent', correct: 20, total: 32, seconds: 1500 })).status === 200, 'mock stored');

// billing
const PRC = await import('../assets/js/pricing.js'); for (const a of PRC.ADDONS) a.ready = a.id === 'writing' || a.id === 'mocks'; // as if these two services were live
r = await A('POST', '/api/billing/checkout', { tier: 'family', cycle: 'yearly', extraSeats: 1, addOns: ['writing', 'mocks', 'tutor'] });
ok(r.status === 200 && r.body.url.startsWith('https://checkout.stripe.com/'), 'checkout returns a Stripe Checkout URL');
const co = calls.find(c => c.path === '/v1/checkout/sessions' && c.method === 'POST').params;
ok(co.get('mode') === 'subscription' && co.get('line_items[0][price]') === 'price_studywise_family_yearly', 'plan price line item');
ok(co.get('line_items[1][price]') === 'price_studywise_sibling_yearly' && co.get('line_items[1][quantity]') === '1', 'sibling line item with quantity');
ok(co.get('line_items[2][price]') === 'price_studywise_addon_writing_yearly' && co.get('line_items[3][price]') === 'price_studywise_addon_mocks', 'recurring and one-off add-ons');
ok(![...co.values()].some(v => v.includes('addon_tutor')), 'a coming-soon add-on is never charged');
ok(![...co.values()].some(v => v.includes('addon_tutor')), 'a "coming soon" add-on is never charged');
ok(+co.get('subscription_data[trial_period_days]') >= 1 && +co.get('subscription_data[trial_period_days]') <= 3, 'remaining days of the 3-day trial carried into Stripe');
ok(calls.every(c => c.auth === 'Bearer sk_test_fake'), 'secret key sent only as Bearer auth');
const sid = r.body.id;
r = await A('POST', '/api/billing/sync', { sessionId: sid });
ok(r.body.family.plan.status === 'active' && r.body.family.plan.tier === 'family' && r.body.family.plan.cycle === 'yearly' && r.body.family.plan.extraSeats === 1, 'returning from checkout activates the plan');
ok(r.body.family.plan.method.label === 'Visa •••• 4242', 'payment method label saved');
ok(r.body.family.invoices[0].id === 'SW-0001' && r.body.family.invoices[0].amount === 24.99, 'invoices synced from Stripe');
ok((await B('POST', '/api/billing/sync', { sessionId: sid })).status === 403, 'another family cannot claim this checkout');
ok((await A('POST', '/api/billing/checkout', { tier: 'solo', cycle: 'monthly' })).status === 409, 'cannot open a second subscription');
ok((await A('POST', '/api/billing/change', { tier: 'solo', cycle: 'monthly' })).status === 400, 'cannot downgrade below the number of children');
r = await A('POST', '/api/billing/change', { tier: 'family', cycle: 'yearly', extraSeats: 2, addOns: [] });
ok(r.body.family.plan.extraSeats === 2 && r.body.family.plan.addOns.length === 0, 'plan change updates sibling quantity and removes add-ons');
const chg = calls.filter(c => c.method === 'POST' && c.path.startsWith('/v1/subscriptions/')).pop().params; ok(chg.get('proration_behavior') === 'always_invoice', 'changes are prorated and invoiced');
r = await A('POST', '/api/billing/seats'); ok(r.body.family.plan.extraSeats === 3, 'adding a sibling on a paid plan updates Stripe');
r = await A('POST', '/api/billing/cancel'); ok(r.body.family.plan.status === 'cancelling', 'cancel → cancels at period end');
r = await A('POST', '/api/billing/resume'); ok(r.body.family.plan.status === 'active', 'resume works');
ok((await A('POST', '/api/billing/portal')).body.url.includes('billing.stripe.com'), 'customer portal link');

// webhooks
const fam = D.q('SELECT * FROM families WHERE stripe_subscription_id IS NOT NULL').get();
const ev = JSON.stringify({ id: 'evt_1', type: 'customer.subscription.updated', data: { object: { id: fam.stripe_subscription_id, customer: fam.stripe_customer_id, metadata: { family_id: fam.id } } } });
ok((await A('POST', '/api/stripe/webhook', ev, { 'Stripe-Signature': 't=1,v1=bad', 'X-Studywise': '' })).status === 400, 'webhook with bad signature rejected');
Object.values(subs).find(s => s.id === fam.stripe_subscription_id).status = 'past_due';
ok((await A('POST', '/api/stripe/webhook', ev, { 'Stripe-Signature': signWebhook(ev, WH), 'X-Studywise': '' })).status === 200, 'signed webhook accepted');
ok(D.q('SELECT plan_status s FROM families WHERE id = ?').get(fam.id).s === 'past_due', 'webhook updates plan status');
ok((await A('POST', '/api/stripe/webhook', ev, { 'Stripe-Signature': signWebhook(ev, WH), 'X-Studywise': '' })).body.duplicate === true, 'duplicate webhook ignored');
const old = signWebhook(ev, WH, Math.floor(Date.now() / 1000) - 3600);
ok((await A('POST', '/api/stripe/webhook', ev.replace('evt_1', 'evt_2'), { 'Stripe-Signature': old, 'X-Studywise': '' })).status === 400, 'stale webhook timestamp rejected');

// AI: hints and insights
ok((await A('GET', '/api/health')).body.ai === true, 'health reports AI enabled');
r = await A('POST', '/api/ai/hint', { topic: 'Place value & rounding', subject: 'maths', prompt: 'Round 4,567 to the nearest hundred.', choices: ['4,600', '4,500'], answer: '4,600', method: ['Look at the tens digit.'] });
ok(r.status === 200 && r.body.hint.includes('digit'), 'AI hint returned');
const call = aiCalls.at(-1); ok(call.body.model === 'claude-opus-5-5' && call.body.fallbacks === 'default' && String(call.headers['anthropic-beta']).includes('server-side-fallback-2026-07-01'), 'Claude request uses claude-opus-5-5 with server-side fallbacks');
ok(call.body.output_config?.format?.type === 'json_schema' && call.body.output_config.effort === 'low', 'structured output + low effort for hints');
aiReply = { hint: 'The answer is 4,600.' }; ok((await A('POST', '/api/ai/hint', { topic: 'x', prompt: 'Round 4,567 to the nearest hundred.', answer: '4,600' })).status === 422, 'a hint that reveals the answer is blocked');
aiReply = { summary: 'Your child is doing well.\n\nKeep going.', actions: ['Practise 10 minutes a day'] };
r = await A('POST', '/api/ai/insights', { facts: { kind: 'report', yearGroup: 5, readiness: 60, gaps: ['Fractions'] } });
ok(r.status === 200 && r.body.actions.length === 1 && r.body.summary.includes('Your child'), 'AI insights returned');
ok(!JSON.stringify(aiCalls.at(-1).body).includes('Ann'), 'no personal names sent to the AI');
ok((await client()('POST', '/api/ai/hint', { prompt: 'x' })).status === 401, 'AI requires sign-in');

// monthly reports + email
r = await A('POST', '/api/reports/generate', { childId: 'c_maya123' }); ok(r.status === 200 && r.body.report.child.name === 'Maya' && Array.isArray(r.body.report.positives) && Array.isArray(r.body.report.concerns), 'monthly report generated (highlights, areas to work on, focus)');
ok((await A('GET', '/api/me')).body.user.emailVerified === false, 'new accounts start with an unconfirmed email');
r = await A('POST', '/api/reports/email', { childId: 'c_maya123' }); ok(r.body.sent === false && r.body.reason === 'unverified', "a child's report is never emailed to an unconfirmed address");
D.q("UPDATE users SET email_verified_at = ? WHERE email IN ('ann@example.com', 'bo@example.com')").run(Date.now()); // the emailed-link flow itself is tested below
r = await A('POST', '/api/reports/email', { childId: 'c_maya123' }); ok(r.body.sent === false && r.body.reason === 'not-configured', 'without an email provider the report is saved but not sent');
const mails = []; const mailSrv = http.createServer(async (req, res) => { let b = ''; for await (const ch of req) b += ch; mails.push({ auth: req.headers.authorization, body: JSON.parse(b) }); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ id: 'em_1' })); });
await new Promise(rs => mailSrv.listen(0, rs)); process.env.RESEND_API_KEY = 're_test'; process.env.RESEND_API_BASE = 'http://127.0.0.1:' + mailSrv.address().port;
/* ---------- account basics: confirm email, forgot/reset/change password ---------- */
{ const C = client(); const linkIn = (m, kind) => (m.body.html.match(new RegExp('#/' + kind + '/([A-Za-z0-9_-]+)')) || [])[1];
  r = await C('POST', '/api/signup', { name: 'Cy Parent', email: 'cy@example.com', password: 'correct-horse' }); await new Promise(rs => setTimeout(rs, 150));
  const wel = mails.find(m => m.body.to[0] === 'cy@example.com' && /Welcome/.test(m.body.subject)); const vt = wel && linkIn(wel, 'verify');
  ok(vt && wel.body.html.includes('http://localhost:9999/app.html#/verify/'), 'the welcome email carries a confirm-your-email link');
  ok(!JSON.stringify(D.q('SELECT * FROM auth_tokens').all()).includes(vt), 'only a hash of the link token is stored');
  ok((await client()('POST', '/api/email/verify', { token: 'nope' })).status === 400, 'a made-up link is rejected');
  r = await client()('POST', '/api/email/verify', { token: vt }); ok(r.status === 200 && r.body.email === 'cy@example.com', 'opening the link confirms the email (works without being logged in)');
  ok((await C('GET', '/api/me')).body.user.emailVerified === true, 'me shows the email as confirmed');
  ok((await client()('POST', '/api/email/verify', { token: vt })).status === 400, 'a link can only be used once');
  const before = mails.length; r = await client()('POST', '/api/password/forgot', { email: 'nobody@example.com' });
  ok(r.status === 200 && r.body.ok && mails.length === before, 'forgot password: same answer for unknown emails, and nothing is sent');
  r = await client()('POST', '/api/password/forgot', { email: 'CY@example.com ' }); const rm = mails.at(-1); const rt = linkIn(rm, 'reset');
  ok(r.body.ok && rm.body.to[0] === 'cy@example.com' && /Reset your KitePrep password/.test(rm.body.subject) && rt, 'forgot password emails a one-hour reset link');
  ok((await client()('POST', '/api/password/reset', { token: rt, password: 'short' })).status === 400, 'reset: short passwords rejected (link not used up)');
  const R2 = client(); r = await R2('POST', '/api/password/reset', { token: rt, password: 'new-password-1' });
  ok(r.status === 200 && r.body.user.email === 'cy@example.com', 'reset sets the new password and signs in');
  ok((await C('GET', '/api/me')).status === 401, 'resetting the password signs out every other device');
  ok((await client()('POST', '/api/login', { email: 'cy@example.com', password: 'correct-horse' })).status === 401 && (await C('POST', '/api/login', { email: 'cy@example.com', password: 'new-password-1' })).status === 200, 'old password stops working; the new one works');
  ok((await client()('POST', '/api/password/reset', { token: rt, password: 'another-pass' })).status === 400, 'a reset link can only be used once');
  ok(mails.some(m => m.body.to[0] === 'cy@example.com' && /password was changed/.test(m.body.subject)), 'a "your password was changed" email is sent');
  ok((await C('POST', '/api/password/change', { current: 'wrong', password: 'brand-new-pass' })).status === 401, 'change password needs the current password');
  r = await C('POST', '/api/password/change', { current: 'new-password-1', password: 'brand-new-pass' }); ok(r.status === 200 && (await C('GET', '/api/me')).status === 200, 'change password works and keeps this device signed in');
  ok((await R2('GET', '/api/me')).status === 401, 'changing the password signs out the other devices');
  globalThis.CY = C;
}
r = await A('POST', '/api/reports/email', { childId: 'c_maya123' }); ok(r.body.sent === true && mails.at(-1).body.to[0] === 'ann@example.com' && /Maya.s KitePrep report/.test(mails.at(-1).body.subject) && mails.at(-1).body.html.includes('What went well'), 'report emailed to the parent with subject and HTML');
r = await A('GET', '/api/reports?childId=c_maya123'); ok(r.body.reports.length === 1 && r.body.reports[0].emailedAt, 'report saved with emailed date');
ok((await B('GET', '/api/reports?childId=c_maya123')).status === 404, 'another family cannot read the report');
await A('PUT', '/api/family', { emailReports: false }); ok((await A('GET', '/api/me')).body.family.emailReports === false, 'parent can switch monthly emails off');
await A('PUT', '/api/family', { emailReports: true });
D.q('DELETE FROM reports').run(); D.q('UPDATE children SET created_at = 0').run(); mails.length = 0;
const { handlerMonthly } = await import('../server/app.js'); const run = await handlerMonthly(new Date(new Date().getFullYear(), new Date().getMonth(), 1, 8));
ok(run.built >= 1 && run.sent >= 1 && mails.length >= 1, `monthly run on the 1st: ${run.built} built, ${run.sent} emailed`);
ok((await handlerMonthly(new Date(new Date().getFullYear(), new Date().getMonth(), 1, 9))).built === 0, 'monthly run is idempotent (no duplicate emails)');
ok((await A('POST', '/api/trial/email', { childId: 'c_maya123' })).status === 404, 'no readiness report email before the day-3 test');
{ const row = D.q('SELECT doc FROM children WHERE id = ?').get('c_maya123'); const doc = JSON.parse(row.doc);
  doc.trial = { report: { v: 1, at: Date.now(), child: { name: 'Maya', year: 5 }, exam: 'Kent Test', goal: 'Kent Test', examDate: Date.now() + 200 * 864e5, weeks: 28, target: 111, test: { score: 70, correct: 14, total: 20, minutes: 21, subjects: [{ s: 'maths', name: 'Maths', n: 6, score: 67 }] }, ability: { band: 'at', text: 'At the Year 5 standard' }, confidence: { index: 70, calibration: { key: 'good', text: 'Well-judged.' }, accSure: 80, accUnsure: 40, rated: 20 }, consistency: { score: 85, label: 'Excellent', activeDays: 3, daysSoFar: 3, days: [{ day: 1, mins: 40, n: 50 }], goalMins: 40 }, commitment: { score: 70, label: 'Good', totalMins: 120, challenges: 2, checkupDone: 100, homework: '1/2', revision: true }, attitude: { score: 72, label: 'Positive', persist: 90, bounce: 60, hints: 10, rushed: 0 }, learning: { traits: [{ k: 'Pace', v: 'Steady', d: 'At exam pace.' }], strongest: 'Maths', watch: 'English' }, readiness: { now: 45, currentStd: 101, rate: 1 }, effort: { observed: { hours: 4.7, perDay: 40, activeDays: 3, std: 113, meets: true }, required: 'steady', plan: 'steady', scenarios: [{ key: 'steady', name: 'Steady', text: '5 days', hours: 3.3, std: 112, meets: true, margin: 1 }] }, level: { lvl: 4, name: 'On track' }, verdict: 'On course to be 11+ ready by Sep 2027.', journey: { milestones: [{ date: Date.now(), std: 105, label: 'Exam', meets: false }], phases: [], focus: ['Fractions'] } } };
  D.q('UPDATE children SET doc = ? WHERE id = ?').run(JSON.stringify(doc), 'c_maya123'); }
mails.length = 0; r = await A('POST', '/api/trial/email', { childId: 'c_maya123' });
ok(r.body.sent === true && mails[0].body.subject.includes('readiness report: Level 4') && mails[0].body.html.includes('Prediction and the effort needed') && mails[0].body.html.includes('Dear Ann'), 'readiness report emailed to the parent after the trial test');
ok((await B('POST', '/api/trial/email', { childId: 'c_maya123' })).status === 404, 'another family cannot email themselves this report');

// lifecycle emails: welcome + admin alert at sign-up, day-1 summary at 7pm, readiness report when the trial ends, admin daily summary
process.env.ADMIN_EMAILS = 'boss@studywise.test, ann@example.com'; mails.length = 0;
const Cc = client(); r = await Cc('POST', '/api/signup', { name: 'Cara Parent', email: 'cara@example.com', password: 'correct-horse' }); await new Promise(rs => setTimeout(rs, 300));
const welcome = mails.find(m => m.body.to[0] === 'cara@example.com');
ok(welcome && /3-day free trial/.test(welcome.body.subject) && welcome.body.html.includes('Your 3 days') && welcome.body.html.includes('Add your child'), 'welcome email sent at sign-up');
ok(mails.some(m => m.body.to[0] === 'boss@studywise.test' && /New KitePrep sign-up: Cara Parent/.test(m.body.subject)), 'admins get a new sign-up alert');
const cara = D.q("SELECT f.* FROM families f JOIN users u ON u.family_id = f.id WHERE u.email = 'cara@example.com'").get();
const tStart = cara.trial_ends - 3 * 864e5; const now1 = tStart + 20 * 3600e3; // 8pm on day 1
const caraKid = { ...childDoc('c_cara1', 'Cleo', ['kent'], 5), dailyMins: 40, log: Array.from({ length: 30 }, (_, i) => ({ d: tStart + 17 * 3600e3 + i * 4e4, topic: i % 2 ? 'm-fractions' : 'm-area', c: i % 3 ? 1 : 0, s: 40 })) };
ok((await Cc('PUT', '/api/children/c_cara1', { doc: caraKid })).status === 200, 'trial child added');
ok((await (await import('../server/app.js')).handlerLifecycle(now1)).day1 === 0, 'no child reports go to an email address that has not been confirmed');
ok((await client()('POST', '/api/email/verify', { token: welcome.body.html.match(/#\/verify\/([A-Za-z0-9_-]+)/)[1] })).status === 200, 'Cara confirms her email from the welcome email');
const { handlerLifecycle } = await import('../server/app.js'); mails.length = 0;
let lr = await handlerLifecycle(tStart + 15 * 3600e3); ok(lr.day1 === 0, 'no day-1 email before 7pm');
lr = await handlerLifecycle(now1); const d1 = mails.find(m => m.body.to[0] === 'cara@example.com');
ok(lr.day1 === 1 && /Day 1 done: Cleo answered 30 questions/.test(d1.body.subject) && d1.body.html.includes('Gaps to work on') && d1.body.html.includes('Check-up results'), 'end-of-day-1 email with results and gaps');
ok((await handlerLifecycle(now1 + 3600e3)).day1 === 0, 'day-1 email is sent only once');
mails.length = 0; lr = await handlerLifecycle(cara.trial_ends + 3600e3);
const rep = mails.find(m => m.body.to[0] === 'cara@example.com');
ok(lr.reports === 1 && /readiness report: Level/.test(rep.body.subject) && rep.body.html.includes('ended before the day-3 readiness test'), 'trial ended without the test: report built from the trial and emailed');
ok(D.q("SELECT source, no_test FROM trial_reports WHERE child_id = 'c_cara1'").get().source === 'server', 'server-built report stored');
r = await Cc('GET', '/api/trial/report?childId=c_cara1'); ok(r.body.report && r.body.report.noTest === true, 'parent can read the report after the trial ends');
ok((await handlerLifecycle(cara.trial_ends + 2 * 3600e3)).reports === 0, 'readiness report email sent only once');
r = await Cc('POST', '/api/trial/report', { childId: 'c_cara1', report: { ...JSON.parse(D.q("SELECT data FROM trial_reports WHERE child_id = 'c_cara1'").get().data), noTest: false } });
ok(r.sent === true || r.body?.sent === true || (await Cc('GET', '/api/trial/report?childId=c_cara1')).body.report.noTest === false, 'a real test report replaces the server-built one');
D.q("DELETE FROM email_log WHERE kind = 'admin-daily'").run(); mails.length = 0; const nine = new Date(); nine.setHours(9, 0, 0, 0); lr = await handlerLifecycle(nine.getTime());
ok(lr.admin === 2 && mails.some(m => /KitePrep today:/.test(m.body.subject) && m.body.html.includes('Trial funnel')), 'admins get the 8am daily summary');
ok((await handlerLifecycle(nine.getTime() + 3600e3)).admin === 0, 'daily summary sent once a day');
ok(D.q("SELECT COUNT(*) n FROM email_log WHERE kind IN ('welcome', 'admin-signup', 'day1', 'readiness', 'admin-daily')").get().n >= 6, 'every email is logged');
// admin dashboard: separate admin accounts and sign-in, never a parent account
ok((await B('GET', '/api/admin/overview')).status === 401, 'non-admins cannot open the admin dashboard');
ok((await A('GET', '/api/admin/overview')).status === 401, 'a parent account whose email is an admin address still cannot open the admin dashboard');
const AD = client(); mails.length = 0;
ok((await AD('POST', '/api/admin/setup', { email: 'cara@example.com' })).status === 200 && !mails.some(m => m.body.to[0] === 'cara@example.com'), 'admin set-up: no link for an address that is not in ADMIN_EMAILS (same reply)');
ok((await AD('POST', '/api/admin/setup', { email: 'ann@example.com' })).status === 200, 'admin set-up asked');
const setupMail = mails.find(m => m.body.to[0] === 'ann@example.com' && /admin password/.test(m.body.subject)); const adminToken = setupMail?.body.text.match(/admin\/set\/([A-Za-z0-9_-]+)/)?.[1];
ok(!!adminToken, 'admin set-up link emailed to the admin address');
ok((await AD('POST', '/api/admin/set-password', { token: adminToken, password: 'short' })).status === 400, 'admin passwords need 12+ characters');
r = await AD('POST', '/api/admin/set-password', { token: adminToken, password: 'a-long-admin-passphrase' }); ok(r.status === 200 && r.body.admin.email === 'ann@example.com', 'admin password set and signed in');
ok((await client()('POST', '/api/admin/set-password', { token: adminToken, password: 'another-long-passphrase' })).status === 400, 'a set-up link works once');
ok((await client()('POST', '/api/admin/login', { email: 'ann@example.com', password: 'correct-horse' })).status === 401, 'the parent password does not open the admin account');
{ const AD2 = client(); ok((await AD2('POST', '/api/admin/login', { email: 'ann@example.com', password: 'a-long-admin-passphrase' })).status === 200 && (await AD2('GET', '/api/admin/me')).body.admin.email === 'ann@example.com', 'admin signs in on the admin page');
  await AD2('POST', '/api/admin/logout', {}); ok((await AD2('GET', '/api/admin/me')).status === 401, 'admin sign-out ends the admin session'); }
r = await AD('GET', '/api/admin/overview');
ok(r.status === 200 && r.body.kpis.families >= 2 && r.body.funnel[0].label === 'Signed up' && r.body.recent.some(f => f.email === 'cara@example.com') && Array.isArray(r.body.levels), 'admin dashboard: KPIs, funnel, readiness levels, recent families');
ok((await A('GET', '/api/me')).body.user.admin === false, 'parent accounts never carry the admin flag');
r = await AD('GET', '/api/admin/emails'); ok(r.body.emails.some(e => e.kind === 'welcome'), 'admin email log');
ok(welcome.body.html.includes('Your login details') && welcome.body.html.includes('cara@example.com') && /#\/forgot/.test(welcome.body.html) && !welcome.body.html.includes('correct-horse'), 'welcome email: login details and forgotten-password link, never the password');
ok((await B('GET', '/api/admin/all')).status === 401 && (await B('GET', '/api/admin/family/x')).status === 401, 'non-admins cannot see members or platform health');
ok((await B('GET', '/api/admin/voices')).status === 401, 'non-admins cannot see the voice log');
{ const C = client(); ok((await C('POST', '/api/voice', { who: 'pip', text: 'Hello' })).status === 401, 'tutor voices are only for signed-in families (they cost money)'); }
r = await B('GET', '/api/voice'); ok(r.status === 200 && r.body.enabled === false && r.body.cast.pip === false, 'without ElevenLabs set up, the app is told to use device voices');
ok((await B('POST', '/api/voice', { who: 'pip', text: 'Hello' })).status === 503, 'no voice line is made until ElevenLabs is set up');
r = await AD('GET', '/api/admin/all');
ok(r.status === 200 && r.body.list.some(x => x.email === 'cara@example.com') && !r.body.list.some(x => x.email === 'ann@example.com') && r.body.trends.weeks.length === 12 && Array.isArray(r.body.flags) && r.body.health.integrations && typeof r.body.health.requests.n === 'number', 'admin: members (admins left out), trends, health and attention list');
const caraId = r.body.list.find(x => x.email === 'cara@example.com').id;
r = await AD('GET', '/api/admin/family/' + caraId); ok(r.status === 200 && r.body.children.some(k => k.name === 'Cleo') && r.body.emails.some(e => e.kind === 'welcome'), 'admin: one family in full, with children and emails sent');
mails.length = 0; r = await AD('POST', '/api/admin/family/' + caraId + '/reset-link', {}); ok(r.body.sent === true && mails.some(m => m.body.to[0] === 'cara@example.com' && /Reset your KitePrep password/.test(m.body.subject)), 'admin can send a family a password reset link');
D.q("UPDATE families SET plan_status = 'trial' WHERE id = ?").run(caraId); const before = D.q('SELECT trial_ends FROM families WHERE id = ?').get(caraId).trial_ends;
r = await AD('POST', '/api/admin/family/' + caraId + '/extend-trial', { days: 3 }); ok(r.status === 200 && r.body.trialEnds >= Math.max(before, Date.now()) + 3 * 864e5 - 5000, 'admin can extend a free trial');
ok((await AD('POST', '/api/admin/family/' + caraId + '/extend-trial', { days: 40 })).status === 400, 'trial extensions are limited to 14 days');
D.q('UPDATE users SET email_verified_at = ? WHERE email = ?').run(Date.now(), 'cara@example.com'); D.q("UPDATE families SET trial_ends = ? WHERE id = ?").run(Date.now() + 20 * 3600e3, caraId);
r = await AD('GET', '/api/admin/trial-reminders'); ok(r.body.due.some(f => f.email === 'cara@example.com' && !f.reminded), 'admin sees trials ending in the next 2 days');
mails.length = 0; r = await AD('POST', '/api/admin/family/' + caraId + '/trial-reminder', {}); ok(r.body.sent === true && mails.some(m => m.body.to[0] === 'cara@example.com' && /free trial ends/.test(m.body.subject) && /nothing is charged/.test(m.body.html)), 'admin sends one family a trial-ending reminder');
r = await AD('POST', '/api/admin/trial-reminders', {}); ok(r.body.sent === 0 && r.body.skipped >= 1, 'bulk reminders skip families already reminded');
r = await AD('GET', '/api/admin/emails?kind=trial-ending'); const te = r.body.emails[0]; ok(te && te.to_addr === 'cara@example.com' && r.body.kinds.some(k => k.kind === 'welcome'), 'email log filters by type');
r = await AD('GET', '/api/admin/email/' + te.id); ok(/nothing is charged/.test(r.body.email.body), 'admin reads the text of an email that was sent');
ok((await AD('POST', '/api/admin/voices/pip', { voiceId: 'not a voice!' })).status === 400, 'a malformed voice ID is refused');
r = await AD('POST', '/api/admin/voices/pip', { voiceId: 'AbCdEf1234567890' }); ok(r.body.cast.find(c => c.id === 'pip').voiceId === 'AbCdEf1234567890' && r.body.cast.find(c => c.id === 'pip').source === 'admin', 'admin sets a tutor voice');
r = await AD('POST', '/api/admin/voices/pip', { voiceId: '' }); ok(r.body.cast.find(c => c.id === 'pip').source !== 'admin', 'admin resets a tutor voice');
ok((await B('POST', '/api/admin/voices/pip', { voiceId: 'AbCdEf1234567890' })).status === 401, 'parents cannot change voices');
r = await AD('GET', '/api/admin/activity'); ok(r.body.events.some(e => e.type === 'signup') && r.body.events.some(e => e.type === 'email') && r.body.events.some(e => e.type === 'admin' && /trial reminder/.test(e.text)), 'activity feed: sign-ups, emails and admin changes');
// key-date reminder emails (deadline 3 weeks before), once only, stop when ticked off
{ const KD = await import('../assets/js/dates.js'); D.q("UPDATE families SET plan_status = 'active' WHERE id = (SELECT family_id FROM users WHERE email = 'ann@example.com')").run();
  const doc = JSON.parse(D.q("SELECT doc FROM children WHERE id = 'c_maya123'").get().doc); const ev = KD.keyDates(doc).find(e => e.kind === 'deadline' && e.days > 25);
  const t = new Date(ev.date - 10 * 864e5); t.setHours(10, 0, 0, 0); mails.length = 0; lr = await handlerLifecycle(t.getTime());
  const rem = mails.find(m => m.body.to[0] === 'ann@example.com' && m.body.subject.startsWith('Deadline: '));
  ok(rem && rem.body.subject.includes(ev.title) && rem.body.html.includes('estimated from the usual pattern') && lr.dates >= 1, `deadline reminder emailed: "${rem && rem.body.subject}"`);
  mails.length = 0; await handlerLifecycle(t.getTime() + 3600e3); ok(!mails.some(m => m.body.subject.includes(ev.title)), 'each reminder is sent once');
  doc.dates = { [ev.id]: { done: true } }; D.q("UPDATE children SET doc = ? WHERE id = 'c_maya123'").run(JSON.stringify(doc));
  const t3 = new Date(ev.date - 2 * 864e5); t3.setHours(10, 0, 0, 0); mails.length = 0; await handlerLifecycle(t3.getTime()); ok(!mails.some(m => m.body.subject.includes(ev.title)), 'no reminder once the parent ticks it off'); }
delete process.env.ADMIN_EMAILS;

// whiteboards: boards, isolation, pictures, "Check my working"
const wdoc = { v: 1, pages: [{ id: 'p1', bg: 'grid', w: 1600, h: 1000, items: [{ id: 's1', t: 'stroke', tool: 'pen', c: '#1B2430', w: 4, pts: [1, 2, .5, 3, 4, .5] }] }] };
r = await A('POST', '/api/boards', { childId: 'c_maya123', title: 'Challenge', mode: 'ai', context: { kind: 'challenge', topic: 'm-area' }, doc: wdoc });
ok(r.status === 200 && r.body.board.version === 1 && r.body.board.doc.pages.length === 1, 'whiteboard created');
const bid = r.body.board.id;
r = await A('GET', '/api/boards?childId=c_maya123'); ok(r.body.boards.length === 1 && !r.body.boards[0].doc && r.body.boards[0].pages === 1 && r.body.boards[0].context.kind === 'challenge', 'lesson history lists boards (without the full drawing)');
ok((await B('GET', `/api/boards/${bid}`)).status === 404, 'another family cannot open the board');
ok((await B('PUT', `/api/boards/${bid}`, { doc: wdoc, version: 1 })).status === 404, '... or overwrite it');
ok((await B('POST', '/api/boards', { childId: 'c_maya123', doc: wdoc })).status === 404, '... or create boards for a child that is not theirs');
r = await A('PUT', `/api/boards/${bid}`, { doc: { ...wdoc, pages: [...wdoc.pages, { id: 'p2', bg: 'lined', w: 1600, h: 1000, items: [] }] }, version: 1, thumb: 'data:image/jpeg;base64,AAAA' }); ok(r.status === 200 && r.body.version === 2, 'board autosave bumps the version');
ok((await A('PUT', `/api/boards/${bid}`, { doc: wdoc, version: 1 })).status === 409, 'stale version → 409 (changed on another device)');
ok((await A('PUT', `/api/boards/${bid}`, { doc: { v: 1, pages: [{ id: 'p', bg: 'grid', w: 1600, h: 1000, items: [{ id: 'x', t: 'image', src: 'javascript:alert(1)', x: 0, y: 0, w: 1, h: 1 }] }] }, version: 2 })).status === 400, 'unsafe board content rejected');
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4a40000000049454e44ae426082', 'hex');
r = await A('POST', `/api/boards/${bid}/assets`, png, { 'Content-Type': 'image/png' }); ok(r.status === 200 && r.body.mime === 'image/png', 'picture uploaded to the board');
const aid = r.body.id;
ok((await A('GET', `/api/boards/${bid}/assets/${aid}`)).status === 200, 'owner can load the picture');
ok((await B('GET', `/api/boards/${bid}/assets/${aid}`)).status === 404, 'other families cannot load the picture');
ok((await A('POST', `/api/boards/${bid}/assets`, Buffer.from('<svg onload=alert(1)></svg>'), { 'Content-Type': 'image/png' })).status === 415, 'a file pretending to be a PNG is rejected (checked by its bytes)');
ok((await A('POST', `/api/boards/${bid}/assets`, Buffer.concat([png, Buffer.alloc(5.1e6)]), { 'Content-Type': 'image/png' })).status === 413, 'over-size picture rejected');
aiReply = { transcription: 'A = 8 × 10 = 80\nB = 5 × 7 = 35\n80 + 35 = 115', interpreted_answer: '115', status: 'correct', misconceptions: [], foundations_ok: true, hint: '', next_step: 'Try a harder one', praise: 'You split the shape perfectly!' };
const qq = { topic: 'm-area', title: 'Perimeter, area & volume', prompt: 'An L-shape is a 13 cm × 10 cm rectangle with a 5 cm × 3 cm rectangle cut from one corner. What is its area in cm²?', answer: '115', method: ['Split the L-shape into A and B.', 'A is 8 by 10, B is 5 by 7.', 'Find each area.', 'Add: 115'], mis: { 130: 'Forgets to remove the cut-out corner' } };
const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 0xFF, 0xD9]).toString('base64');
r = await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', boardId: bid, image: jpg, given: '115', question: qq });
ok(r.status === 200 && r.body.source === 'ai' && r.body.status === 'correct' && r.body.transcription.includes('80 + 35'), 'Check my working: transcription + status returned');
const cc = aiCalls.at(-1).body; ok(cc.messages[0].content[0].type === 'image' && cc.messages[0].content[0].source.media_type === 'image/jpeg' && cc.model === 'claude-opus-5-5' && cc.output_config.format.type === 'json_schema', 'the board picture goes to Claude as an image, with structured output');
ok(!JSON.stringify(cc).includes('Maya') && !JSON.stringify(cc).includes('ann@example.com'), 'no names or emails sent with the picture');
aiReply = { transcription: '13 × 10 = 130', interpreted_answer: '130', status: 'incorrect', misconceptions: [{ label: 'Forgets to remove the cut-out corner', evidence: 'Line 1 uses the whole rectangle, but it should be 115' }], foundations_ok: false, hint: 'The answer is 115.', next_step: 'Write 115', praise: 'Nice clear writing!' };
r = await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', boardId: bid, image: jpg, given: '130', question: qq });
ok(r.body.status === 'incorrect' && r.body.misconceptions[0].label.includes('cut-out'), 'misconception identified from the working');
ok(!JSON.stringify(r.body).includes('115'), 'feedback never reveals the answer (leaky hint, next step and evidence replaced)');
r = await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', boardId: bid, image: jpg, given: '130', correction: '13 × 10 = 130\n5 × 3 = 15', question: qq });
ok(JSON.stringify(aiCalls.at(-1).body).includes('5 × 3 = 15'), "the pupil's correction of a misread number is passed to the AI");
ok(D.q('SELECT COUNT(*) n FROM board_checks WHERE child_id = ?').get('c_maya123').n === 3 && D.q('SELECT corrected FROM board_checks ORDER BY rowid DESC LIMIT 1').get().corrected === 1, 'checks are logged for knowledge-gap analysis');
ok((await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', image: 'data:image/png;base64,PHN2Zz48L3N2Zz4=', given: '1', question: qq })).status === 400, 'a non-picture "image" is rejected');
ok((await B('POST', '/api/whiteboard/check', { childId: 'c_maya123', given: '1', question: qq })).status === 404, 'another family cannot check work for this child');
r = await A('POST', '/api/boards', { childId: 'c_maya123', title: 'Test', mode: 'assessment', doc: wdoc }); ok((await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', boardId: r.body.board.id, given: '1', question: qq })).status === 403, 'no AI checking during an assessment');
const aiKey = process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_API_KEY;
r = await A('POST', '/api/whiteboard/check', { childId: 'c_maya123', given: '130', question: qq }); ok(r.body.source === 'mock' && r.body.status === 'incorrect' && r.body.misconceptions[0].label.includes('cut-out') && !JSON.stringify(r.body).includes('115'), 'without AI the mock analyser marks the answer and spots known mix-ups');
process.env.ANTHROPIC_API_KEY = aiKey;
ok((await A('DELETE', `/api/boards/${bid}`)).status === 200 && D.q('SELECT COUNT(*) n FROM board_assets WHERE board_id = ?').get(bid).n === 0, 'deleting a board deletes its pictures');

// trial expiry blocks access
D.q("UPDATE families SET trial_ends = ? WHERE id = (SELECT family_id FROM users WHERE email = 'bo@example.com')").run(Date.now() - 1000);
ok((await B('GET', '/api/me')).body.family.access === false, 'expired trial → access false');
ok((await A('GET', '/server/app.js')).status === 404 && (await A('GET', '/package.json')).status === 404, 'server source is not served');
ok((await A('GET', '/app.html')).status === 200, 'app is served');
ok((await A('DELETE', '/api/children/c_leo1234')).status === 200, 'child deleted');
/* ---------- your data: export and delete ---------- */
{ const C = globalThis.CY; ok((await C('PUT', '/api/children/c_cyk1234', { doc: childDoc('c_cyk1234', 'Kit') })).status === 200, 'third family adds a child');
  const r1 = await fetch(BASE + '/api/account/export', { headers: { Cookie: (await (async () => { const x = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studywise': '1' }, body: JSON.stringify({ email: 'cy@example.com', password: 'brand-new-pass' }) }); return x.headers.get('set-cookie').split(';')[0]; })()) } });
  const ex = await r1.json(); ok(r1.headers.get('content-disposition').includes('attachment') && ex.account.email === 'cy@example.com' && Array.isArray(ex.children) && 'answers' in ex && 'whiteboards' in ex && !JSON.stringify(ex).includes('scrypt$'), 'data export: a downloadable JSON of everything we hold (never the password hash)');
  ok(!JSON.stringify(ex).includes('Maya'), "the export holds only this family's data");
  ok((await C('POST', '/api/account/delete', { password: 'brand-new-pass' })).status === 400, 'delete needs DELETE typed to confirm');
  ok((await C('POST', '/api/account/delete', { password: 'wrong', confirm: 'DELETE' })).status === 401, 'delete needs the password');
  const fid = D.q("SELECT family_id FROM users WHERE email = 'cy@example.com'").get().family_id;
  r = await C('POST', '/api/account/delete', { password: 'brand-new-pass', confirm: 'DELETE' });
  ok(r.status === 200 && !D.q("SELECT 1 FROM users WHERE email = 'cy@example.com'").get() && !D.q('SELECT 1 FROM families WHERE id = ?').get(fid) && !D.q('SELECT 1 FROM children WHERE family_id = ?').get(fid) && !D.q('SELECT 1 FROM email_log WHERE family_id = ?').get(fid), 'delete account removes the family, children and email log');
  ok((await C('GET', '/api/me')).status === 401, 'and signs out'); await new Promise(rs => setTimeout(rs, 200));
  ok(mails.some(m => m.body.to[0] === 'cy@example.com' && /has been deleted/.test(m.body.subject)) && !D.q("SELECT 1 FROM email_log WHERE to_addr = 'cy@example.com'").get(), 'a goodbye email is sent, with no record of the address kept');
}
/* ---------- retention rules ---------- */
{ const C = client(); await C('POST', '/api/signup', { name: 'Old Trial', email: 'old@example.com', password: 'correct-horse' }); const ofid = D.q("SELECT family_id FROM users WHERE email = 'old@example.com'").get().family_id;
  await C('POST', '/api/signup', { name: 'Gone Quiet', email: 'quiet@example.com', password: 'correct-horse' }); const qfid = D.q("SELECT family_id FROM users WHERE email = 'quiet@example.com'").get().family_id;
  const { handlerLifecycle: hl } = await import('../server/app.js'); const t0 = Date.now();
  D.q("UPDATE families SET plan_status = 'active', stripe_subscription_id = 'sub_quiet' WHERE id = ?").run(qfid);
  await hl(t0); ok(D.q('SELECT 1 FROM families WHERE id = ?').get(ofid), 'a fresh trial is kept');
  await hl(t0 + 370 * 864e5); ok(!D.q('SELECT 1 FROM families WHERE id = ?').get(ofid), 'a trial that never subscribed is deleted 12 months after it ended');
  ok(D.q('SELECT 1 FROM families WHERE id = ?').get(qfid), 'paying families are never removed by the retention rules');
  D.q("UPDATE families SET plan_status = 'cancelled', stripe_subscription_id = NULL, trial_ends = ? WHERE id = ?").run(t0 + 1000 * 864e5, qfid); D.q("UPDATE users SET last_seen_at = ? WHERE email = 'quiet@example.com'").run(t0 - 731 * 864e5);
  await hl(t0); ok(D.q("SELECT 1 FROM email_log WHERE kind = 'inactive-warn' AND family_id = ?").get(qfid) && D.q('SELECT 1 FROM families WHERE id = ?').get(qfid), 'unused for 2 years: warned first, not deleted');
  await hl(t0 + 10 * 864e5); ok(D.q('SELECT 1 FROM families WHERE id = ?').get(qfid), 'still kept during the 30-day notice');
  await hl(t0 + 31 * 864e5); ok(!D.q('SELECT 1 FROM families WHERE id = ?').get(qfid), 'deleted 30 days after the warning');
}
/* ---------- compression and backups ---------- */
{ const r1 = await fetch(BASE + '/assets/js/store.js', { headers: { 'Accept-Encoding': 'br, gzip' } }); const body = await r1.text();
  ok(r1.headers.get('content-encoding') === 'br' && body.includes('export function'), 'JavaScript is served brotli-compressed (the browser unpacks it)');
  const { backupNow, pruneBackups, backedUpToday } = await import('../server/backup.js'); const { mkdtempSync, readdirSync, utimesSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'swb-')); const f = backupNow(D, { dir });
  const { openDb: od } = await import('../server/db.js'); const copy = od(f); ok(copy.q('SELECT COUNT(*) n FROM families').get().n === D.q('SELECT COUNT(*) n FROM families').get().n, 'a backup is a complete, readable copy of the database'); copy.close();
  ok(backedUpToday({ dir }), 'the nightly job knows a backup was made today');
  const old = new Date(Date.now() - 20 * 864e5); const f2 = backupNow(D, { dir, now: old }); utimesSync(f2, old, old);
  ok(pruneBackups({ dir }) === 1 && readdirSync(dir).length === 1, 'backups older than 14 days are removed'); }
/* ---------- error monitoring ---------- */
r = await client()('POST', '/api/errors', { message: 'TypeError: x is undefined', detail: 'at kid.js:12', url: '/app.html#/kid' }); ok(r.status === 200 && D.q("SELECT 1 FROM errors WHERE source = 'browser' AND message LIKE 'TypeError%'").get(), 'browser errors are recorded');
process.env.ADMIN_EMAILS = 'ann@example.com'; const NB = client(); await NB('POST', '/api/signup', { name: 'Not Admin', email: 'na@example.com', password: 'correct-horse' }); r = await NB('GET', '/api/admin/errors'); ok(r.status === 401, 'only admins can read the error log');
process.env.ADMIN_EMAILS = 'ann@example.com'; r = await AD('GET', '/api/admin/errors'); ok(r.status === 200 && r.body.errors[0].message.startsWith('TypeError'), 'admins see recent errors');
/* ---------- question library ---------- */
{ const Q = { topic: 'm-fractions', sub: 'of', level: 2, type: 'mc', prompt: 'What is **3/4** of 36?', answer: '27', wrong: [{ text: '9', why: 'Finds 1/4 only' }, { text: '12' }, { text: '48' }], explain: ['Divide by 4: 9.', 'Multiply by 3: 27.'], status: 'draft' };
  const NB2 = client(); await NB2('POST', '/api/signup', { name: 'Not Admin 2', email: 'na2@example.com', password: 'correct-horse' });
  ok((await NB2('POST', '/api/admin/questions', Q)).status === 401 && (await NB2('GET', '/api/admin/questions')).status === 401, 'only admins can add or list library questions');
  ok((await client()('GET', '/api/questions')).status === 401, 'library questions need a signed-in family');
  r = await AD('POST', '/api/admin/questions', Q); const qid = r.body.question?.id;
  ok(r.status === 200 && /^lq_/.test(qid) && r.body.question.author === 'ann@example.com', 'an admin adds a question (draft)');
  ok((await AD('POST', '/api/admin/questions', { ...Q, wrong: [{ text: '9' }] })).status === 400, 'a badly formed question is rejected with a reason');
  ok((await NB2('GET', '/api/questions')).body.questions.length === 0, 'drafts are not served to families');
  r = await AD('PUT', `/api/admin/questions/${qid}`, { ...Q, status: 'live' }); ok(r.body.question.status === 'live', 'made live');
  const served = (await NB2('GET', '/api/questions')).body.questions; ok(served.length === 1 && served[0].id === qid && !('author' in served[0]), 'live questions are served to every family (without the author)');
  const csvRows = [{ row: 2, id: qid, ...Q, prompt: 'What is 3/4 of 40?', answer: '30', wrong: [{ text: '10' }, { text: '12' }], status: 'live' }, { row: 3, ...Q, topic: 'v-analogies', sub: 'core', type: 'input', wrong: [], prompt: 'Hand : glove :: foot : ____', answer: 'sock', status: 'draft' }, { row: 4, ...Q, answer: '' }];
  r = await AD('POST', '/api/admin/questions/import', { questions: csvRows });
  ok(r.body.added === 1 && r.body.updated === 1 && r.body.errors.length === 1 && r.body.errors[0].row === 4, 'spreadsheet import: adds new rows, updates rows by id, reports bad rows by row number');
  ok((await AD('GET', '/api/admin/questions')).body.questions.length === 2 && (await NB2('GET', '/api/questions')).body.questions[0].answer === '30', 'the update reaches families');
  ok((await AD('DELETE', `/api/admin/questions/${qid}`)).status === 200 && (await NB2('GET', '/api/questions')).body.questions.length === 0, 'deleting a question removes it from practice'); }
/* ---------- free readiness check: email the report ---------- */
{ const P = client(); const res = { year: 5, exam: 'kent', subjects: [{ subject: 'maths', correct: 2, total: 3, score: 80, missed: ['m-ratio'] }, { subject: 'english', correct: 1, total: 3, score: 30, missed: ['e-cloze'] }, { subject: 'vr', correct: 3, total: 3, score: 120 }, { subject: 'nvr', correct: 2, total: 3, score: 70 }] };
  ok((await P('POST', '/api/leads', { email: 'nope', consent: true, result: res })).status === 400, 'readiness report: a valid email is required');
  ok((await P('POST', '/api/leads', { email: 'pam@example.com', result: res })).status === 400, 'readiness report: the parent must tick to agree to the email');
  ok((await P('POST', '/api/leads', { email: 'pam@example.com', consent: true, result: { year: 9 } })).status === 400, 'readiness report: impossible results are rejected');
  const before = mails.length; r = await P('POST', '/api/leads', { email: 'Pam@Example.com', consent: true, tips: true, result: { ...res, overallLabel: 'HACKED' } });
  await new Promise(rs => setTimeout(rs, 100)); const m = mails.slice(before).find(x => x.body.to[0] === 'pam@example.com');
  ok(r.status === 200 && m && /readiness check/.test(m.body.subject) && m.body.html.includes('Ratio') && m.body.html.includes('/check.html') && !m.body.html.includes('HACKED'), 'the report is emailed, with topics to work on, and nothing the browser sent is shown as-is');
  const unsub = m.body.html.match(/api\/leads\/unsubscribe\?t=([A-Za-z0-9_-]+)/)[1]; const row = D.q("SELECT * FROM leads WHERE email = 'pam@example.com'").get();
  ok(row.tips === 1 && row.year === 5 && !JSON.stringify(row).includes(unsub), 'stored: email, results summary and tips choice (only a hash of the unsubscribe link)');
  const u = await fetch(BASE + '/api/leads/unsubscribe?t=' + unsub); ok(u.status === 200 && (await u.text()).includes("won't hear from us") && D.q("SELECT tips FROM leads WHERE email = 'pam@example.com'").get().tips === 0, 'one click unsubscribes');
  ok((await P('GET', '/api/admin/leads')).status === 401, 'the list of parents is admin-only');
  r = await AD('GET', '/api/admin/leads'); ok(r.status === 200 && r.body.total === 1 && r.body.recent[0].email === 'pam@example.com', 'admins see how many reports were emailed'); }
/* ---------- practice papers: paper 1 free, papers 2–10 for families with a live trial or plan ---------- */
{ const get = (path, cookie) => fetch(BASE + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} });
  let r = await get('/api/papers/maths/01'); const buf = Buffer.from(await r.arrayBuffer());
  ok(r.status === 200 && r.headers.get('content-type') === 'application/pdf' && buf.subarray(0, 5).toString() === '%PDF-' && /Paper-01\.pdf/.test(r.headers.get('content-disposition')), 'paper 1 is a free PDF download, no sign-in needed');
  r = await get('/api/papers/nvr/01-answers'); ok(r.status === 200 && /Answers\.pdf/.test(r.headers.get('content-disposition')), 'paper 1 answer booklet is free too');
  r = await get('/api/papers/maths/02'); ok(r.status === 303 && r.headers.get('location').endsWith('#/login'), 'paper 2 without signing in → sent to log in');
  ok((await get('/papers/maths/KitePrep-11plus-Mathematics-Paper-02.pdf')).status === 404, 'the PDFs cannot be fetched directly as static files');
  for (const bad of ['/api/papers/history/01', '/api/papers/maths/11', '/api/papers/maths/00', '/api/papers/maths/1', '/api/papers/maths/..%2F..%2Fserver%2Fapp.js']) ok((await get(bad)).status === 404, 'unknown paper rejected: ' + bad);
  const su = await fetch(BASE + '/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studywise': '1' }, body: JSON.stringify({ name: 'Pat Papers', email: 'pat@example.com', password: 'correct-horse' }) });
  const ck = su.headers.get('set-cookie').split(';')[0];
  r = await get('/api/papers/english/07-answers', ck); ok(r.status === 200 && r.headers.get('cache-control').includes('no-store'), 'a family on a trial can download papers 2–10 (not cached publicly)');
  D.q("UPDATE families SET plan_status = 'trial', trial_ends = ? WHERE id = (SELECT family_id FROM users WHERE email = 'pat@example.com')").run(Date.now() - 1000);
  r = await get('/api/papers/vr/05', ck); ok(r.status === 303 && r.headers.get('location').endsWith('#/parent/billing'), 'trial ended → sent to choose a plan');
  D.q("UPDATE families SET plan_status = 'active' WHERE id = (SELECT family_id FROM users WHERE email = 'pat@example.com')").run();
  ok((await get('/api/papers/vr/05', ck)).status === 200, 'an active plan unlocks the papers again'); }
ok((await A('POST', '/api/logout')).status === 200 && (await A('GET', '/api/me')).status === 401, 'logout ends the session');

console.log(`\n${passed} API checks passed`);
app.close(); stripeSrv.close(); aiSrv.close(); mailSrv.close(); D.close();
