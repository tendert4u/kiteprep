// Live test of the AI features against the real Claude API.    npm run ai-check
// Needs ANTHROPIC_API_KEY (from console.anthropic.com → Settings → API keys, with billing set up).
// It starts the app in memory (no database file, no emails), signs up a test family and checks:
//   1. the server reports AI as switched on        3. a hint helps without giving the answer away
//   2. "Check my working" reads correct working     4. it spots the mistake in wrong working, without the answer
//   5. parent insight summaries are written
// About 5 API calls in total: a few pence.
import http from 'node:http';
import { readFileSync } from 'node:fs';

if (!process.env.ANTHROPIC_API_KEY) { console.error('✗ ANTHROPIC_API_KEY is not set.\n  Create a key at console.anthropic.com → Settings → API keys, then run:\n  ANTHROPIC_API_KEY=sk-ant-... npm run ai-check'); process.exit(1); }
// Check the key's shape first (without printing it), then ask Anthropic directly, so a bad key gets a clear message.
{ const raw = process.env.ANTHROPIC_API_KEY; const k = raw.trim().replace(/^["']|["']$/g, ''); if (k !== raw) { process.env.ANTHROPIC_API_KEY = k; console.log('ℹ Removed spaces or quote marks around the key.'); }
  const odd = [...k].filter(c => !/[A-Za-z0-9_-]/.test(c)); console.log(`ℹ Key: starts "${k.slice(0, 13)}", ${k.length} characters${odd.length ? `, unexpected characters: ${JSON.stringify([...new Set(odd)])}` : ''}`);
  const problems = []; if (!k.startsWith('sk-ant-')) problems.push('It should start with "sk-ant-". Create one at console.anthropic.com → Settings → API keys.');
  if (odd.includes('.') || k.length < 60) problems.push('It looks like the shortened preview from the key list (it has dots, or is too short). The full key is shown only once, right after "Create key": make a new one and copy it from that pop-up.');
  if (odd.some(c => c !== '.')) problems.push('It contains characters a key never has (quote marks, spaces or changed dashes). Copy it straight from the Console, not through a notes app.');
  try { const r = await fetch('https://api.anthropic.com/v1/models', { headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01' } });
    if (r.status === 401) problems.push('Anthropic says this key is not valid (401). Check it hasn\'t been deleted or disabled in the Console, or make a new one.');
    else if (r.ok) console.log('✓ Anthropic accepts the key');
    else console.log(`ℹ Anthropic replied ${r.status} to the key check`); } catch (e) { console.log(`ℹ Couldn't reach api.anthropic.com to check the key (${e.message}). Check your internet connection.`); }
  if (problems.length) { console.error('\n✗ The API key needs fixing:\n  - ' + problems.join('\n  - ')); process.exit(1); } }
delete process.env.RESEND_API_KEY; delete process.env.STRIPE_SECRET_KEY;
const { openDb } = await import('../server/db.js'); const { createApp } = await import('../server/app.js');
const D = openDb(':memory:'); const srv = http.createServer(createApp(D)); await new Promise(r => srv.listen(0, r)); const BASE = `http://127.0.0.1:${srv.address().port}`;
let cookie = ''; const call = async (method, path, body) => {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', 'X-Studywise': '1', ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { /* */ } return { status: r.status, body: j };
};
const img = f => 'data:image/jpeg;base64,' + readFileSync(new URL(`../tests/fixtures/${f}`, import.meta.url)).toString('base64');
let fails = 0; const check = (ok, label, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${label}${detail ? `\n    ${detail}` : ''}`); if (!ok) fails++; };
const t0 = Date.now();
try {
  const h = await call('GET', '/api/health'); check(h.body?.ai === true, 'Server reports the AI is switched on (ai: true)');
  await call('POST', '/api/signup', { name: 'AI Test', email: `ai-test-${Date.now()}@example.com`, password: 'correct-horse-battery' });
  await call('PUT', '/api/children/c_aitest1', { doc: { id: 'c_aitest1', name: 'Test', year: 5, exams: ['kent'], avatar: '🦊', pin: '', progress: {}, coins: 0, log: [], homework: [], mocks: [], certificates: [], owned: [], equipped: {}, ledger: [], schools: [] } });
  const question = { topic: 'm-area', title: 'Perimeter, area & volume', prompt: 'An L-shape is a 13 cm × 10 cm rectangle with a 5 cm × 3 cm rectangle cut from one corner. What is its area in cm²?', answer: '115', method: ['Split the L-shape into two rectangles, A and B.', 'A is 8 cm by 10 cm, B is 5 cm by 7 cm.', 'Add the two areas.'] };

  const hint = await call('POST', '/api/ai/hint', { topic: 'Fractions', subject: 'maths', prompt: 'What is 3/4 of 36?', choices: ['27', '9', '12', '48'], answer: '27', method: ['Divide by 4.', 'Multiply by 3.'] });
  check(hint.status === 200 && hint.body.hint && !/\b27\b/.test(hint.body.hint), 'A hint helps without giving the answer away', hint.body?.hint || hint.body?.error);

  const good = await call('POST', '/api/whiteboard/check', { childId: 'c_aitest1', image: img('working-correct.jpg'), given: '115', question });
  check(good.status === 200 && good.body.source === 'ai' && good.body.status === 'correct', '"Check my working" reads correct handwriting and marks it right', good.status === 200 ? `Read: ${JSON.stringify(good.body.transcription)} · status: ${good.body.status} · "${good.body.praise || good.body.next_step || ''}"` : good.body?.error);

  const bad = await call('POST', '/api/whiteboard/check', { childId: 'c_aitest1', image: img('working-wrong.jpg'), given: '130', question });
  check(bad.status === 200 && bad.body.source === 'ai' && bad.body.status !== 'correct' && !JSON.stringify(bad.body).includes('115'), 'It spots the mistake in wrong working, and never reveals the answer', bad.status === 200 ? `Status: ${bad.body.status} · mix-ups: ${(bad.body.misconceptions || []).map(m => m.label).join('; ') || 'none'} · hint: "${bad.body.hint || ''}"` : bad.body?.error);

  const ins = await call('POST', '/api/ai/insights', { facts: { kind: 'report', yearGroup: 5, exam: 'Kent Test', readiness: 62, stats: { questions: 140, accuracy: 71 }, wentWell: ['Fractions'], concerns: ['Area of compound shapes'], gaps: ['Area: L-shapes'] } });
  check(ins.status === 200 && ins.body.summary && ins.body.summary.length > 40, 'Parent insight summaries are written', ins.body?.summary?.slice(0, 220) || ins.body?.error);
} catch (e) { check(false, 'The test could not finish', e.message); }
console.log(`\n${fails ? `✗ ${fails} check(s) failed` : '✓ All AI checks passed'} in ${Math.round((Date.now() - t0) / 1000)}s`);
srv.close(); D.close(); process.exit(fails ? 1 : 0);
