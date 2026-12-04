// Pip and friends: the KitePrep tutors. Pip is the host; each subject has its own tutor, wearing
// that subject's colour. Each is a 3D avatar image shown in a 200x240 SVG frame (see tutorSVG below).

export const CREW = {
  pip: {
    intro: 'your learning buddy', pitch: 1.05,
    name: 'Pip', role: 'Your guide', subject: null, she: false,
    blurb: 'Plans your day, cheers you on and shows you round.',
    skin: '#F4C6A0', shade: '#DE9F78', line: '#C98258', hair: '#4A2C1D', hairHi: '#7A4B32', brow: '#3A2216', iris: '#5A3A26',
    top: ['#3B5BDB', '#2E49BE', '#22388F'], style: 'pip', freckles: true,
  },
  amara: {
    intro: 'your maths tutor', pitch: 1.08,
    name: 'Amara', role: 'Maths', subject: 'maths', she: true,
    blurb: 'Loves a shortcut and always shows her working.',
    skin: '#8D5A3B', shade: '#6E4027', line: '#5A321D', hair: '#1D1512', hairHi: '#3B2C26', brow: '#1D1512', iris: '#3A2216',
    top: ['#E8553A', '#C9432B', '#9E321F'], style: 'puffs', tie: '#FFC23D',
  },
  kai: {
    intro: 'your English tutor', pitch: 1.02,
    name: 'Kai', role: 'English', subject: 'english', she: false,
    blurb: 'Reads everything, collects brilliant words.',
    skin: '#EFC7A0', shade: '#D29E76', line: '#BE875E', hair: '#17181E', hairHi: '#3C4152', brow: '#17181E', iris: '#2B1B12',
    top: ['#0E9488', '#0B7A70', '#075E56'], style: 'fringe', glasses: true,
  },
  aisha: {
    intro: 'your verbal reasoning tutor', pitch: 1.06,
    name: 'Aisha', role: 'Verbal reasoning', subject: 'vr', she: true,
    blurb: 'Cracks codes and spots the pattern in any word.',
    skin: '#B97C52', shade: '#9A6038', line: '#83502E', hair: '#E27FA8', hairHi: '#C9618D', brow: '#2A1A12', iris: '#3A2216',
    top: ['#5B55D6', '#4A44BC', '#38329A'], style: 'hijab',
  },
  rosa: {
    intro: 'your non-verbal reasoning tutor', pitch: 1.1,
    name: 'Rosa', role: 'Non-verbal reasoning', subject: 'nvr', she: true,
    blurb: 'Turns, flips and folds shapes in her head.',
    skin: '#DDA77D', shade: '#C0865C', line: '#A9714A', hair: '#3B2116', hairHi: '#6A3B26', brow: '#2E1A11', iris: '#4A2E1E',
    top: ['#E0661F', '#BD5214', '#8F3C0E'], style: 'long', clip: '#FFC23D',
  },
};
export const CREW_ORDER = ['pip', 'amara', 'kai', 'aisha', 'rosa'];
const BY_SUBJECT = Object.fromEntries(Object.entries(CREW).filter(([, c]) => c.subject).map(([id, c]) => [c.subject, id]));
/** The tutor who teaches a topic (by its subject); Pip for anything else. */
export const tutorFor = topic => BY_SUBJECT[topic?.subject] || 'pip';
export const tutorName = topic => CREW[tutorFor(topic)].name;

const Q = ['M8.84 11Q8.94 10.37 9.6 9.8Q19.7 1.2 21 1.2V11Z', 'M21 1.2Q22.3 1.2 32.4 9.8Q33.06 10.37 33.16 11L21 11Z', 'M21 29.3Q20.3 29.3 19.6 28.3L9.3 12.5Q8.72 11.71 8.84 11H21Z', 'M33.16 11Q33.28 11.71 32.7 12.5L22.4 28.3Q21.7 29.3 21 29.3V11Z'];
const W = 'fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"';
const GLYPHS = `<path d="M15.6 7.6h3.4M17.3 5.9v3.4" ${W} stroke-width="1.1"/><path d="M25.3 5.4l2 3.4h-4z" ${W} stroke-width="1"/><path d="M13.4 20.6l2.4-6.4 2.4 6.4M14.3 18.4h3" ${W} stroke-width="1.2"/><path d="M23.6 15.4a1.9 1.9 0 1 1 2.6 1.8c-.7.3-.9.7-.9 1.4" ${W} stroke-width="1.2"/><circle cx="25.3" cy="20.4" r=".75" fill="#fff"/>`;
// A kite on a string, flown from the raised hand ({ kite: true }).
export const kiteFrom = (hx, hy) => `<g class="pip-kite" style="transform-origin:${hx}px ${hy}px"><path d="M${hx} ${hy}Q${hx + 25} ${Math.round(hy * .45)} 238 0" class="pip-string"/><g transform="translate(196 -56) scale(2)"><g transform="rotate(14 21 15)">${Q.map((d, i) => `<path d="${d}" class="k${i + 1}"/>`).join('')}<path d="M21 2V28.6M9 11H33" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>${GLYPHS}<path d="M21 30C22 33 25 33.4 25.4 36S28 39 30.5 39.6" fill="none" class="pip-ktail"/><path d="M22.9 32.9l1.9-1.4v2.6zM22.9 32.9l-1.6 1.6-.7-2.5z" class="k1"/><path d="M26.6 37.3l1.9-1.4v2.6zM26.6 37.3l-1.6 1.6-.7-2.5z" class="k3"/></g></g></g>`;
export const KITE = kiteFrom(170, 89);
// The tutors are the owner's 3D avatar art (tools/tutors-hd), placed on a common canvas by tools/fit-avatars.py and split by tools/avatar-parts.py into
// a body and a waving hand (assets/img/tutors/<id>-body.webp, <id>-hand.webp). They're drawn inside the same 200x240
// SVG frame the older vector tutors used so every caller keeps working. PARTS (from avatar-parts.py) says where each
// tutor's eyes are, for the blinking eyelids, where the wrist is, for the hand wave, and where the top of the mouth
// is: while a tutor talks (.talking), the mouth opens and closes over smooth skin (<id>-jaw.webp, <id>-mouth.webp). blink/wave are
// [seconds per cycle, start offset] so the tutors never blink or wave in step. HAND is where Pip's kite string starts.
const PARTS = {
  pip: { lids: [[53.7, 98.9, 14.4, 11.8], [103.6, 99.6, 14.2, 11.7]], lid: '#EAB380', wrist: [163.8, 152.2], mouth: [39.36, 50.5], blink: [4.3, 0], wave: [3.6, 0] },
  amara: { lids: [[63.7, 102.6, 14.8, 12.0], [112.6, 103.0, 14.1, 11.8]], lid: '#C16E40', wrist: [165.0, 155.7], mouth: [44.2, 51.74], blink: [5.2, -1.7], wave: [4.1, -1.4] },
  kai: { lids: [[53.4, 99.2, 14.4, 12.4], [105.1, 99.8, 14.2, 12.1]], lid: '#EAB688', wrist: [164.6, 154.5], mouth: [39.36, 51.36], blink: [3.8, -2.9], wave: [3.3, -2.6] },
  aisha: { lids: [[56.4, 92.6, 14.4, 11.8], [105.7, 93.1, 13.9, 11.7]], lid: '#D17F4A', wrist: [164.3, 146.8], mouth: [40.55, 48.14], blink: [4.7, -0.8], wave: [4.6, -0.6] },
  rosa: { lids: [[60.7, 99.5, 14.5, 12.1], [111.5, 99.8, 14.1, 11.5]], lid: '#EBAC74', wrist: [168.0, 153.3], mouth: [43.08, 51.49], blink: [5.6, -3.6], wave: [3.9, -3.1] },
};
const HAND = { pip: [168, 125], amara: [173, 129], kai: [171, 126], aisha: [171, 118], rosa: [175, 127] };
const imgURL = f => {
  const rel = `assets/img/tutors/${f}.webp`;
  try { return typeof location === 'undefined' ? rel : new URL(`../img/tutors/${f}.webp`, import.meta.url).href; } catch { return rel; }
};
const pct = (v, of) => `${+(v / of * 100).toFixed(2)}%`;
// 'mini' (chat bubbles, small cards) crops to head and shoulders so the face reads at small sizes.
export function tutorSVG(id = 'pip', cls = '', { kite = false } = {}) {
  if (!CREW[id]) id = 'pip';
  const [hx, hy] = HAND[id], P = PARTS[id], [wx, wy] = P.wrist;
  const lids = P.lids.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${P.lid}"/><path d="M${+(x - rx).toFixed(1)} ${y}Q${x} ${+(y + ry * 1.25).toFixed(1)} ${+(x + rx).toFixed(1)} ${y}" fill="none" stroke="#2A1810" stroke-width="1.6" stroke-linecap="round"/>`).join('');
  return `<svg class="pip tutor-${id} ${cls}${kite ? ' with-kite' : ''}" viewBox="${kite ? '0 -64 270 304' : /\bmini\b/.test(cls) ? '14 0 172 172' : '0 0 200 240'}" aria-hidden="true">${kite ? kiteFrom(hx, hy) : ''}
<g class="pip-av">
 <image href="${imgURL(id + '-body')}" width="200" height="240"/>
 <image class="pip-jaw" href="${imgURL(id + '-jaw')}" width="200" height="240"/>
 <image class="pip-mouth" href="${imgURL(id + '-mouth')}" width="200" height="240" style="transform-origin:${P.mouth[0]}% ${P.mouth[1]}%;animation-duration:${(0.55 + CREW_ORDER.indexOf(id) * 0.05).toFixed(2)}s"/>
 <g class="pip-lids" style="animation-duration:${P.blink[0]}s;animation-delay:${P.blink[1]}s">${lids}</g>
 <image class="pip-hand" href="${imgURL(id + '-hand')}" width="200" height="240" style="transform-origin:${pct(wx, 200)} ${pct(wy, 240)};animation-duration:${P.wave[0]}s;animation-delay:${P.wave[1]}s"/>
</g>
</svg>`;
}
