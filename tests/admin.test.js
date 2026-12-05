// Admin dashboard calculations (adminops.js) on the example families, and the welcome email's login details.
import assert from 'node:assert/strict';
import { adminMetrics } from '../assets/js/admin.js';
import { members, trends, learning, attention, membersCsv } from '../assets/js/adminops.js';
import { sampleInput, sampleHealth } from '../assets/js/admin-sample.js';
import { welcomeEmail } from '../assets/js/emails.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const now = Date.now(); const input = sampleInput(now); const m = adminMetrics(input, now); const list = members(input, now);

ok(input.families.length === 10 && list.length === 10, '10 example families, all listed as members');
ok(list[0].created >= list.at(-1).created, 'members are listed newest first');
const by = n => list.find(x => x.name === n);
ok(by('Sam Lee').status === 'past_due' && by('Hannah Brooks').status === 'cancelling' && by('Daniel Kim').status === 'cancelled' && by('Amira Hassan').status === 'trial ended' && by('Chloe Martin').status === 'trial', 'each family gets the right status');
ok(by('Olu Adeyemi').activity === 'no child' && by('Megan Price').activity === 'not started' && by('Grace Obi').activity === 'active' && by('Tom Reed').activity === 'quiet', 'activity: no child, not started, active, quiet');
ok(!by('Olu Adeyemi').verified && by('Priya Shah').verified, 'unconfirmed email addresses are shown');
ok(by('Priya Shah').kids.length === 2 && by('Priya Shah').mins30 > 0, 'children and learning minutes per family');

const t = trends(input, now);
ok(t.weeks.length === 12 && t.months.length === 12 && t.weeks.at(-1).start > t.weeks[0].start, '12 weeks and 12 months of trends');
ok(t.weeks.reduce((s, w) => s + w.signups, 0) === input.families.filter(f => f.created >= t.weeks[0].start).length, 'weekly sign-ups add up');
ok(t.months.reduce((s, x) => s + x.revenue, 0) > 0 && t.statuses.reduce((s, x) => s + x.n, 0) === 10, 'revenue per month, and every family counted once by status');
ok(t.retention.base > 0 && t.retention.pct >= 0 && t.retention.pct <= 100 && t.churn.cancelled30 === 1, 'retention after 4 weeks and cancellations in 30 days');

const L = learning(input, now);
ok(L.answers30 > 0 && L.subjects.length === 4 && L.hours.length === 24, 'learning: answers, four subjects, 24 hours of the day');
ok(L.weakest.length && L.weakest.every(x => x.n >= 20) && L.weakest[0].acc <= L.weakest.at(-1).acc, 'hardest topics need 20+ answers and are sorted hardest first');
ok(L.weakest[0].title === 'Fractions' || /Fractions|Algebra|Series/.test(L.weakest[0].title), `the hardest topic is one the example pupils find hard (${L.weakest[0].title})`);
ok(L.settings.find(s => s.label === 'Home school').n === 2, 'main school and home school pupils are counted');

const flags = attention({ m, list, health: sampleHealth(now) }, now);
const levels = flags.map(f => f.level); ok(levels.indexOf('urgent') <= levels.indexOf('warn') && levels.lastIndexOf('warn') < levels.indexOf('info'), 'attention: urgent first, then things to look at, then information');
ok(flags.some(f => f.level === 'urgent' && f.title === 'Payment failing: Sam Lee'), 'a failing payment is urgent');
ok(flags.some(f => f.title === 'Cancelling: Hannah Brooks') && flags.some(f => f.title === 'Paying, but not learning: Tom Reed'), 'cancelling and paying-but-not-learning families are flagged');
ok(flags.some(f => f.title === 'No child added: Olu Adeyemi') && flags.some(f => /draft/.test(f.title)), 'families with no child, and draft questions, are flagged');
const broken = attention({ m, list, health: { ...sampleHealth(now), integrations: { stripe: false, email: false, ai: true }, errors24: { server: 12, browser: 0 }, emailsFailed24: 2, backup: { enabled: true, last: now - 3 * 864e5 }, requests: { p95: 2500 } } }, now);
for (const t of ['Emails are not being sent', 'No database backup in the last day', '12 server errors in 24 hours', '2 emails failed to send in 24 hours']) ok(broken.some(f => f.level === 'urgent' && f.title === t), `platform problem flagged as urgent: ${t}`);
ok(broken.some(f => f.title === 'The site is slow') && broken.some(f => f.title === 'Payments are not switched on'), 'slow responses and payments switched off are flagged');

const csv = membersCsv(list).split('\n'); ok(csv.length === 11 && csv[0].startsWith('Joined,Parent,Email') && csv.some(r => r.includes('sam.lee@example.com')), 'members download as a spreadsheet');

// welcome email: login details, never the password
const w = welcomeEmail({ parentName: 'Ann Smith', trialEnds: now + 3 * 864e5, email: 'ann@example.com', loginUrl: 'https://kiteprep.com/app.html#/login', forgotUrl: 'https://kiteprep.com/app.html#/forgot', appUrl: 'https://kiteprep.com/app.html#/parent/add' });
ok(w.html.includes('Your login details') && w.html.includes('ann@example.com') && w.html.includes('#/forgot') && w.html.includes('kiteprep.com/app.html'), 'welcome email has the sign-in link, email address and forgotten-password link');
ok(/never send passwords/.test(w.html) && /PIN/.test(w.html) && /YOUR LOGIN DETAILS/.test(w.text), 'it explains passwords are never emailed, children use a PIN, and the plain-text version has it too');
console.log(`\n${passed} admin checks passed`);
