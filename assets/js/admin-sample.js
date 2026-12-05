// Example data for the admin dashboard preview: 10 made-up families (fictional names, example.com addresses) with a
// realistic mix of trials, paying, cancelling, failing payments and quiet accounts. Only used when "Show example data"
// is switched on in the local preview; never sent anywhere and never used on the live site.
const DAY = 864e5;
const TOPICS = ['m-place-value', 'm-calculation', 'm-fractions', 'm-area', 'm-algebra', 'e-spelling', 'e-grammar', 'e-comprehension', 'v-letter-codes', 'v-analogies', 'n-series', 'n-reflection'];
const HARD = { 'm-fractions': 0.45, 'm-algebra': 0.5, 'n-series': 0.55 };

export function sampleInput(now = Date.now()) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const log = (from, to, perWeek, skill = 0.75) => { const out = [];
    for (let d = from; d >= to; d--) { if (rnd() > perWeek / 7) continue; const day = new Date(now - d * DAY); day.setHours(rnd() < 0.7 ? 17 + Math.floor(rnd() * 3) : 9 + Math.floor(rnd() * 4), Math.floor(rnd() * 60), 0, 0);
      const n = 12 + Math.floor(rnd() * 20); for (let i = 0; i < n; i++) { const t = TOPICS[Math.floor(rnd() * TOPICS.length)]; out.push({ d: day.getTime() + i * 50e3, topic: t, c: rnd() < (HARD[t] ?? skill) ? 1 : 0, s: 25 + Math.floor(rnd() * 50) }); } }
    return out.filter(x => x.d < now); };
  const kid = (name, year, lg, setting = 'school', exams = ['kent'], level = null) => ({ name, year, doc: { exams, log: lg, schedule: { setting }, ...(level ? { trial: { report: { level: { lvl: level } } } } : {}) } });
  const F = [
    ['Priya Shah', 'priya.shah@example.com', 95, 'active', [kid('Arjun', 5, log(94, 0, 5, 0.8), 'school', ['kent'], 4), kid('Anya', 3, log(60, 1, 3, 0.7), 'school', ['universal'])], { tier: 'family', cycle: 'yearly' }],
    ['Tom Reed', 'tom.reed@example.com', 70, 'active', [kid('Ella', 5, log(69, 12, 4, 0.72), 'school', ['bucks'], 3)], { tier: 'solo', cycle: 'monthly' }],
    ['Grace Obi', 'grace.obi@example.com', 62, 'active', [kid('Tobi', 4, log(61, 0, 6, 0.85), 'home', ['universal'], 4)], { tier: 'solo', cycle: 'monthly' }],
    ['Sam Lee', 'sam.lee@example.com', 48, 'past_due', [kid('Noah', 5, log(47, 3, 3, 0.66), 'school', ['kent'], 2)], { tier: 'solo', cycle: 'monthly' }],
    ['Hannah Brooks', 'hannah.b@example.com', 40, 'cancelling', [kid('Ruby', 5, log(39, 20, 2, 0.6), 'school', ['bucks'], 2)], { tier: 'solo', cycle: 'monthly', cancelIn: 9 }],
    ['Daniel Kim', 'daniel.kim@example.com', 33, 'cancelled', [kid('Leo', 4, log(32, 26, 2, 0.6), 'school', ['kent'], 1)], { tier: 'solo', cycle: 'monthly', updatedAgo: 12 }],
    ['Amira Hassan', 'amira.h@example.com', 21, 'trial ended', [kid('Zain', 5, log(21, 19, 6, 0.7), 'home', ['kent'], 3)], {}],
    ['Chloe Martin', 'chloe.m@example.com', 2, 'trial', [kid('Isla', 5, log(2, 0, 7, 0.74))], { trialLeftH: 20 }],
    ['Olu Adeyemi', 'olu.a@example.com', 1, 'trial', [], { unverified: true }],
    ['Megan Price', 'megan.p@example.com', 0, 'trial', [kid('Finn', 4, [], 'school', ['universal'])], { unverified: true }]
  ];
  const families = [], children = [], invoices = [];
  F.forEach(([name, email, ago, status, kids, x], i) => {
    const id = 'f_example' + i; const created = now - ago * DAY - 3 * 3600e3;
    const plan = { 'trial ended': 'trial', cancelling: 'active' }[status] || status;
    families.push({ id, name, email, created, demo: false, plan: { tier: x.tier || 'solo', cycle: x.cycle || 'monthly', status: plan, trialEnds: x.trialLeftH ? now + x.trialLeftH * 3600e3 : created + 3 * DAY }, extraSeats: x.tier === 'family' ? 1 : 0, addOns: [],
      verified: !x.unverified, lastSeen: now - Math.min(ago, 2) * DAY, cancelAt: x.cancelIn ? now + x.cancelIn * DAY : null, renewsAt: plan === 'active' ? now + 12 * DAY : null, updated: x.updatedAgo ? now - x.updatedAgo * DAY : created });
    kids.forEach((k, j) => children.push({ id: `c_example${i}_${j}`, familyId: id, name: k.name, year: k.year, created: created + 900e3, doc: { ...k.doc, name: k.name, year: k.year } }));
    if (['active', 'past_due', 'cancelling', 'cancelled'].includes(status)) { const yearly = x.cycle === 'yearly'; const step = yearly ? 365 : 30;
      for (let t = created + 3 * DAY; t < now - (status === 'cancelled' ? 12 * DAY : 0); t += step * DAY) invoices.push({ amount: yearly ? 279 + 79 : 24.99, status: status === 'past_due' && t > now - 20 * DAY ? 'open' : 'paid', at: t }); }
  });
  const emails = families.flatMap(f => [{ kind: 'welcome', status: 'sent', at: f.created }, { kind: 'admin-signup', status: 'sent', at: f.created }]).concat([{ kind: 'day1', status: 'sent', at: now - 20 * 3600e3 }, { kind: 'reset', status: 'bounced', at: now - 30 * 3600e3 }]);
  return { families, children, emails, checks: [{ source: 'ai', at: now - 2 * DAY }, { source: 'ai', at: now - DAY }], invoices };
}
export function sampleHealth(now = Date.now()) {
  return { at: now, sample: true, uptimeS: 6 * 86400 + 4 * 3600, node: 'v22', memMB: 142, dbMB: 3.4, integrations: { stripe: true, email: true, ai: true, admins: 1, publicUrl: true },
    requests: { n: 812, errors: 0, avg: 38, p95: 140 }, errors24: { server: 0, browser: 1 }, emailsFailed24: 0, backup: { enabled: true, last: now - 14 * 3600e3, count: 14 },
    sessions: 9, signins24: 7, library: { live: 46, draft: 3 }, leads7: { n: 2, signedUp: 0 }, skillReports30: 5, tables: { families: 10, children: 10, answers: 1988, boards: 6, emails: 22 } };
}
