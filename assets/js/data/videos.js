// Kite Club videos: the KitePrep YouTube channel's videos, shown inside the members' area (videos.js).
//
// INCOMPLETE INTEGRATION: the channel has not been created yet, so every entry below is a PLACEHOLDER with yt: null,
// and the page shows it as "Coming soon". To publish a video:
//   1. Upload it to the KitePrep channel as "Unlisted" (so it can't be found by search) and, for lessons, "Made for kids".
//   2. Copy its 11-character id from the link (youtube.com/watch?v=THIS_PART or youtu.be/THIS_PART).
//   3. Put it in `yt` below (or add a new entry), then deploy. Bump the cache name in sw.js so members get the new list.
// Videos play in YouTube's privacy-enhanced mode (youtube-nocookie.com), and only after someone presses play.

/** The channel. Fill in `url` once the channel exists; until then the page doesn't link to it. */
export const YT_CHANNEL = { name: 'KitePrep', handle: '@KitePrep', url: null };

/** Playlists, in the order they're shown. `for: 'parents'` playlists only appear in the parent area. */
export const PLAYLISTS = [
  { id: 'maths', name: 'Maths with Amara', icon: '🔢', subject: 'maths', tutor: 'amara', for: 'kids' },
  { id: 'english', name: 'English with Kai', icon: '📖', subject: 'english', tutor: 'kai', for: 'kids' },
  { id: 'vr', name: 'Verbal reasoning with Aisha', icon: '🔤', subject: 'vr', tutor: 'aisha', for: 'kids' },
  { id: 'nvr', name: 'Non-verbal reasoning with Rosa', icon: '🔷', subject: 'nvr', tutor: 'rosa', for: 'kids' },
  { id: 'exam', name: 'Exam technique with Pip', icon: '⏱️', subject: null, tutor: 'pip', for: 'kids' },
  { id: 'parents', name: 'Guides for parents', icon: '👨‍👩‍👧', subject: null, tutor: 'pip', for: 'parents' },
];

/** yt: YouTube video id, or null while the video isn't published (placeholder). years: school years it's shown to (a pupil's
 *  "Just my year" list). length: exact running time, if known. note: replaces the years line on the card, e.g. for catch-up videos. guide: a written guide
 *  (data/parent-guides.js) linked from the card. */
export const VIDEOS = [
  { yt: 'bHWX8BkTqG4', playlist: 'maths', title: 'Long multiplication, step by step', years: [5, 6] },
  { yt: 'yyNBngKVFVw', playlist: 'maths', title: 'Equivalent fractions adventure', years: [3, 4, 5, 6], minutes: 5, length: '4:56', note: 'Year 3 level · good for filling gaps with fractions' },
  { yt: null, playlist: 'maths', title: 'Adding fractions with different denominators', years: [5, 6], minutes: 6 },
  { yt: null, playlist: 'maths', title: 'Place value up to a million', years: [4, 5], minutes: 5 },
  { yt: null, playlist: 'maths', title: 'Times tables tricks for 6, 7 and 8', years: [3, 4], minutes: 5 },
  { yt: null, playlist: 'english', title: 'Finding clues: inference questions', years: [4, 5, 6], minutes: 6 },
  { yt: null, playlist: 'english', title: 'Fronted adverbials and commas', years: [4, 5], minutes: 4 },
  { yt: null, playlist: 'english', title: 'Planning a story in five minutes', years: [5, 6], minutes: 6 },
  { yt: null, playlist: 'vr', title: 'Hidden words in sentences', years: [4, 5, 6], minutes: 5 },
  { yt: null, playlist: 'vr', title: 'Letter codes: moving along the alphabet', years: [5, 6], minutes: 6 },
  { yt: null, playlist: 'nvr', title: 'Spotting the rule in a shape sequence', years: [4, 5, 6], minutes: 5 },
  { yt: null, playlist: 'nvr', title: 'Reflections and rotations', years: [4, 5, 6], minutes: 5 },
  { yt: null, playlist: 'exam', title: 'Using your time in a timed test', years: [4, 5, 6], minutes: 4 },
  { yt: null, playlist: 'exam', title: 'Checking your answers', years: [3, 4, 5, 6], minutes: 3 },
  { yt: null, playlist: 'parents', title: 'How the 11+ works', years: [3, 4, 5, 6], minutes: 8, guide: 'how-the-11-plus-works' },
  { yt: null, playlist: 'parents', title: 'Reading your child’s KitePrep report', years: [3, 4, 5, 6], minutes: 6, guide: 'reading-your-kiteprep-report' },
  { yt: null, playlist: 'parents', title: 'KS2 SATs scaled scores explained', years: [5, 6], minutes: 6, guide: 'ks2-sats-scaled-scores' },
];

/** A YouTube id is 11 letters, digits, - or _. Anything else is treated as not published. */
export const validYt = id => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id);
