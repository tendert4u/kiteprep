// Studywise pricing — the single source of truth for the website, the app and the server.
// Stripe prices are created from this file by scripts/stripe-setup.js (matched by lookup key).

export const PLANS = {
  solo: { name: 'Solo', seats: 1, monthly: 24.99, yearly: 199, blurb: 'One child, everything included' },
  family: { name: 'Family', seats: 2, monthly: 34.99, yearly: 279, blurb: 'Two children, plus add more siblings' }
};
export const SIBLING = { monthly: 9.99, yearly: 79, max: 6 };
// `ready: false` = shown as "coming soon" and can't be bought. Only switch an add-on on once the service is staffed
// and you can deliver exactly what its description says (selling a service you can't provide breaks consumer law).
export const ADDONS = [
  { id: 'tutor', ready: false, name: 'Live 1:1 tutor sessions', price: 119, per: 'month', detail: '4 × 45-minute online sessions a month with a qualified 11+ tutor, booked around your diary.' },
  { id: 'writing', ready: false, name: 'Creative writing marking', price: 19.99, per: 'month', detail: '4 pieces of writing marked each month by an English specialist, with detailed feedback within 72 hours.' },
  { id: 'mocks', ready: false, name: 'School-specific mock exam pack', price: 14.99, per: 'one-off', detail: '6 full-length timed mocks in your target exam\'s format, with a detailed marked report.' },
  { id: 'interview', ready: false, name: 'Interview & scholarship prep', price: 29.99, per: 'month', detail: 'Independent-school interview practice, scholarship stretch papers and a mock interview video call.' },
  { id: 'books', ready: false, name: 'Printed workbook bundle', price: 24.99, per: 'one-off', detail: 'Four printed practice books (one per subject) posted to your door for offline practice.' },
  { id: 'coach', ready: false, name: 'Parent strategy call', price: 39, per: 'one-off', detail: '30-minute call with an 11+ consultant: school choices, timeline and a personal study plan.' }
];
export const readyAddOns = (ids = []) => ids.filter(id => ADDONS.find(a => a.id === id)?.ready);
export const PAY_METHODS = [
  { id: 'card', name: 'Debit / credit card', icons: 'Visa · Mastercard · Amex' },
  { id: 'apple', name: 'Apple Pay', icons: '' }, { id: 'google', name: 'Google Pay', icons: '' },
  { id: 'paypal', name: 'PayPal', icons: '' }, { id: 'dd', name: 'Direct Debit', icons: 'UK bank account' },
  { id: 'klarna', name: 'Klarna — pay yearly in 3', icons: 'Yearly plans only' }
];
export function quote(tier, cycle, extraSeats = 0, addOns = []) {
  const p = PLANS[tier]; const base = p[cycle]; const sib = (tier === 'family' ? extraSeats : 0) * SIBLING[cycle];
  const recurring = ADDONS.filter(a => addOns.includes(a.id) && a.per === 'month').reduce((t, a) => t + a.price * (cycle === 'yearly' ? 12 : 1), 0);
  const oneOff = ADDONS.filter(a => addOns.includes(a.id) && a.per === 'one-off').reduce((t, a) => t + a.price, 0);
  const total = base + sib + recurring + oneOff;
  const saving = cycle === 'yearly' ? (p.monthly * 12 + (tier === 'family' ? extraSeats * SIBLING.monthly * 12 : 0)) - (base + sib) : 0;
  return { base, sib, recurring, oneOff, total: Math.round(total * 100) / 100, saving: Math.round(saving * 100) / 100, seats: p.seats + (tier === 'family' ? extraSeats : 0) };
}
export const money = n => '£' + Number(n).toFixed(2).replace(/\.00$/, '');


/** Stripe lookup keys. Monthly add-ons have a yearly twin (12 × price) because one subscription has one billing interval. */
export const lookupKey = {
  plan: (tier, cycle) => `studywise_${tier}_${cycle}`,
  sibling: cycle => `studywise_sibling_${cycle}`,
  addon: (id, cycle) => { const a = ADDONS.find(x => x.id === id); return a.per === 'month' ? `studywise_addon_${id}_${cycle}` : `studywise_addon_${id}`; }
};
export const pence = n => Math.round(n * 100);
