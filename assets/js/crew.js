// Pip and friends: the KitePrep tutors. Pip is the host; each subject has its own tutor, wearing
// that subject's colour. One drawing system for all of them: semi-flat, light from the top left,
// viewBox 0 0 200 240, with the same animation hooks (pip-headg, pip-eyes, pip-mouth, pip-arm).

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
export const KITE = `<g class="pip-kite"><path d="M173 124Q198 58 238 0" class="pip-string"/><g transform="translate(196 -56) scale(2)"><g transform="rotate(14 21 15)">${Q.map((d, i) => `<path d="${d}" class="k${i + 1}"/>`).join('')}<path d="M21 2V28.6M9 11H33" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>${GLYPHS}<path d="M21 30C22 33 25 33.4 25.4 36S28 39 30.5 39.6" fill="none" class="pip-ktail"/><path d="M22.9 32.9l1.9-1.4v2.6zM22.9 32.9l-1.6 1.6-.7-2.5z" class="k1"/><path d="M26.6 37.3l1.9-1.4v2.6zM26.6 37.3l-1.6 1.6-.7-2.5z" class="k3"/></g></g></g>`;
const BADGE = '<g transform="translate(126 206) scale(.56) translate(-100 -193)"><path d="M100 176L87 191L100 211L113 191Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M100 176L87 191H100Z" class="k1"/><path d="M100 176L113 191H100Z" class="k2"/><path d="M87 191L100 211V191Z" class="k3"/><path d="M113 191L100 211V191Z" class="k4"/><path d="M100 177V210M88 191H112" stroke="#fff" stroke-width="2"/></g>';

const FACE = 'M59 100C59 70 77 55 100 55C123 55 141 70 141 100C141 128 124 147 100 147C76 147 59 128 59 100Z';
const ears = c => `<ellipse cx="59" cy="106" rx="7.5" ry="10.5" fill="${c.skin}"/><path d="M57 101Q61 106 58 112" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="141" cy="106" rx="7.5" ry="10.5" fill="${c.skin}"/><path d="M143 101Q139 106 142 112" fill="none" stroke="${c.line}" stroke-width="1.6" stroke-linecap="round"/>`;

// Hair (or hijab) drawn behind the face, and in front of it.
function hairBack(c) {
  switch (c.style) {
    case 'puffs': return [16, 184].map(x => { const cx = x === 16 ? 62 : 138; return `<g fill="${c.hair}"><circle cx="${cx}" cy="52" r="19"/>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(cx + 17 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(52 + 17 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="7"/>`).join('')}</g><circle cx="${cx - 5}" cy="46" r="6" fill="${c.hairHi}" opacity=".7"/><ellipse cx="${cx + (x === 16 ? 12 : -12)}" cy="66" rx="5" ry="3.4" fill="${c.tie}" transform="rotate(${x === 16 ? 40 : -40} ${cx + (x === 16 ? 12 : -12)} 66)"/>`; }).join('') + `<path d="M57 104C53 68 74 50 100 50C126 50 147 68 143 104Z" fill="${c.hair}"/>` + ears(c);
    case 'hijab': return `<path d="M50 108C46 62 72 38 100 38C128 38 154 62 150 108C150 144 138 162 122 172H78C62 162 50 144 50 108Z" fill="${c.hair}"/>`;
    case 'long': return `<path d="M52 108C46 62 72 40 100 40C130 40 154 62 148 108C152 132 150 152 144 170H56C50 152 48 132 52 108Z" fill="${c.hair}"/>`;
    default: return `<path d="M56 106C50 64 72 40 101 40C131 40 152 62 145 106Z" fill="${c.hair}"/>` + ears(c);
  }
}
function hairFront(c) {
  switch (c.style) {
    case 'puffs': return `<path d="M58 96C58 70 76 56 100 56C124 56 142 70 142 96C136 80 122 70 100 69C78 70 64 80 58 96Z" fill="${c.hair}"/><path d="M76 62C86 57 104 56 116 59C104 58 88 60 76 66Z" fill="${c.hairHi}"/>`;
    case 'fringe': return `<path d="M56 99C51 64 73 41 101 41C129 41 150 62 144 98C141 93 137 91 133 90L129 83L123 89L117 82L110 88L103 81L96 87L89 81L82 87L75 82L69 89C64 92 59 95 56 99Z" fill="${c.hair}"/><path d="M80 66C92 54 112 50 128 58C114 56 98 58 86 66Z" fill="${c.hairHi}"/>`;
    case 'hijab': return `<path d="M60 96C62 68 80 52 100 52C120 52 138 68 140 96C132 74 118 64 100 64C82 64 68 74 60 96Z" fill="${c.hair}"/><path d="M64 140C72 156 88 162 100 162C112 162 128 156 136 140C138 152 134 166 124 174C110 180 90 180 76 174C66 166 62 152 64 140Z" fill="${c.hair}"/><path d="M84 168C94 172 106 172 116 168" fill="none" stroke="${c.hairHi}" stroke-width="2" stroke-linecap="round"/>`;
    case 'long': return `<path d="M56 102C52 64 74 41 102 41C130 41 150 62 144 100C140 84 130 72 116 66C108 76 88 82 70 84C64 88 59 94 56 102Z" fill="${c.hair}"/><path d="M84 62C96 52 116 50 130 58C116 56 100 58 90 66Z" fill="${c.hairHi}"/><path d="M58 104C56 122 58 140 64 156L60 166C52 146 52 124 58 104Z" fill="${c.hair}"/><rect x="117" y="66" width="13" height="5.4" rx="2.7" fill="${c.clip}" transform="rotate(-24 123 69)"/>`;
    default: return `<path d="M56 99C51 64 73 41 102 41C131 41 150 62 144 98C141 88 137 81 131 77C129 86 121 90 112 88C115 83 114 78 112 75C105 84 93 88 82 86C85 82 85 78 84 75C77 84 68 90 62 93C59 95 57 97 56 99Z" fill="${c.hair}"/><path d="M84 75C90 60 108 52 124 58C114 56 102 58 94 64C89 68 86 71 84 75Z" fill="${c.hairHi}"/><path d="M112 75C118 66 128 64 134 70C128 68 120 70 112 75Z" fill="${c.hairHi}"/>`;
  }
}

/** The SVG for one tutor. kite: fly the KitePrep kite from the raised hand. */
export function tutorSVG(id = 'pip', cls = '', { kite = false } = {}) {
  const c = CREW[id] || CREW.pip; const [top, topSh, topIn] = c.top;
  const lash = c.she ? `<path d="M77.4 99.6l-2.6-1.6M122.6 99.6l2.6-1.6" stroke="#1A1210" stroke-width="1.8" stroke-linecap="round"/>` : '';
  const glasses = c.glasses ? `<g fill="none" stroke="#1E2433" stroke-width="2.4"><rect x="73" y="95" width="22" height="18" rx="7" fill="#fff" fill-opacity=".14"/><rect x="105" y="95" width="22" height="18" rx="7" fill="#fff" fill-opacity=".14"/><path d="M95 102Q100 99 105 102M73 101L62 99M127 101L138 99" stroke-linecap="round"/></g>` : '';
  const freckles = c.freckles ? `<g fill="#B8714C" opacity=".55"><circle cx="69" cy="116" r=".9"/><circle cx="73" cy="114.6" r=".9"/><circle cx="76" cy="117" r=".9"/><circle cx="124" cy="117" r=".9"/><circle cx="127" cy="114.6" r=".9"/><circle cx="131" cy="116" r=".9"/></g>` : '';
  return `<svg class="pip tutor-${id} ${cls}${kite ? ' with-kite' : ''}" viewBox="${kite ? '0 -64 270 304' : '0 0 200 240'}" aria-hidden="true">${kite ? KITE : ''}
<g class="pip-body">
 <path d="M48 240L47 210C48 190 62 178 84 170L100 174L116 170C134 175 146 183 150 196L152 210L152 240Z" fill="${top}"/>
 <path d="M66 204C64 216 63 228 63 240" fill="none" stroke="${topSh}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
 <path d="M70 180C72 161 84 153 100 157C116 153 128 161 130 180C119 194 81 194 70 180Z" fill="${topSh}"/>
 <path d="M79 178C83 167 91 163 100 165C109 163 117 167 121 178C110 187 90 187 79 178Z" fill="${topIn}"/>
 <path d="M86 174C90 182 110 182 114 174V168H86Z" fill="#000" opacity=".22"/>
 <path d="M92 186C92 196 90 204 89 212M108 186C108 196 110 204 111 212" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
 <rect x="86.6" y="210" width="4.6" height="7" rx="2" fill="#E6EAF5"/><rect x="108.8" y="210" width="4.6" height="7" rx="2" fill="#E6EAF5"/>
 ${BADGE}
</g>
<g class="pip-arm">
 <path d="M136 188C150 184 161 176 166 166C170 159 172 154 172 148" fill="none" stroke="${top}" stroke-width="22" stroke-linecap="round"/>
 <path d="M140 196C150 194 158 188 163 180" fill="none" stroke="${topSh}" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>
 <path d="M162 144H182L181 154H163Z" fill="${topSh}"/>
 <g fill="${c.skin}"><rect x="163" y="122" width="19" height="22" rx="8"/><rect x="163.2" y="110" width="5.4" height="17" rx="2.7" transform="rotate(-10 166 124)"/><rect x="169" y="106.5" width="5.6" height="19" rx="2.8"/><rect x="175" y="108" width="5.4" height="18" rx="2.7" transform="rotate(7 177.7 124)"/><rect x="180.4" y="113" width="5" height="14" rx="2.5" transform="rotate(16 183 126)"/><rect x="155.5" y="127" width="5.6" height="14" rx="2.8" transform="rotate(-50 161 136)"/></g>
 <path d="M178 124C182 130 182 138 177 143" fill="none" stroke="${c.shade}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
</g>
<g class="pip-headg">
 <g transform="translate(100 168) scale(.86) translate(-100 -161)">
 ${hairBack(c)}
 <path d="M90 133V161Q100 167 110 161V133Z" fill="${c.skin}"/>
 <path d="M90 143Q100 153 110 143V153Q100 160 90 153Z" fill="${c.shade}" opacity=".45"/>
 <path d="${FACE}" fill="${c.skin}"/>
 <path d="M74 136C82 144 91 147 100 147C109 147 118 144 126 136C118 141 109 143 100 143C91 143 82 141 74 136Z" fill="${c.shade}" opacity=".35"/>
 ${hairFront(c)}
 <path d="M75 92Q83 87 91 90M109 90Q117 87 125 92" fill="none" stroke="${c.brow}" stroke-width="3.2" stroke-linecap="round"/>
 <g class="pip-eyes">
  <ellipse cx="84" cy="104" rx="6.2" ry="7.4" fill="${c.iris}"/><ellipse cx="116" cy="104" rx="6.2" ry="7.4" fill="${c.iris}"/>
  <ellipse cx="84" cy="104.4" rx="3.4" ry="4" fill="#1A1210"/><ellipse cx="116" cy="104.4" rx="3.4" ry="4" fill="#1A1210"/>
  <circle cx="85.6" cy="101.6" r="2.1" fill="#fff"/><circle cx="117.6" cy="101.6" r="2.1" fill="#fff"/><circle cx="82.6" cy="107.2" r=".9" fill="#fff"/><circle cx="114.6" cy="107.2" r=".9" fill="#fff"/>
  <path d="M77 100Q84 94 91 99M109 99Q116 94 123 100" fill="none" stroke="#1A1210" stroke-width="2.2" stroke-linecap="round"/>${lash}
 </g>
 ${glasses}
 <path d="M97 116Q100 119 103 116" fill="none" stroke="${c.line}" stroke-width="2" stroke-linecap="round"/>
 <ellipse cx="72" cy="120" rx="8" ry="5" fill="#FF7A7A" opacity="${c.skin < '#C' ? '.16' : '.26'}"/><ellipse cx="128" cy="120" rx="8" ry="5" fill="#FF7A7A" opacity="${c.skin < '#C' ? '.16' : '.26'}"/>
 ${freckles}
 <g class="pip-mouth"><path d="M88 124Q100 140 112 124Q100 128 88 124Z" fill="#7E2433"/><path d="M94 132Q100 137 106 132Q100 129 94 132Z" fill="#F07A86"/><path d="M90 124.8Q100 127.6 110 124.8L109.2 127Q100 129.6 90.8 127Z" fill="#fff"/></g>
 </g>
</g>
</svg>`;
}
