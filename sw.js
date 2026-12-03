// Offline-first service worker: the whole app works without a connection once installed.
const CACHE = 'studywise-v41';
const ASSETS = ['./', 'index.html', 'app.html', 'manifest.webmanifest', 'assets/css/styles.css', 'assets/icons/icon.svg', 'assets/icons/icon-192.png',
  'assets/js/app.js', 'assets/js/learner.js', 'assets/js/explain.js', 'assets/js/detail.js', 'assets/js/houses.js', 'assets/js/report.js', 'assets/js/data/skills.js', 'assets/js/api.js', 'assets/js/pricing.js', 'assets/js/util.js', 'assets/js/store.js', 'assets/js/ui.js', 'assets/js/session.js', 'assets/js/kid.js', 'assets/js/parent.js', 'assets/js/tutor.js', 'assets/js/crew.js', 'assets/js/landing.js',
  'assets/js/data/exams.js', 'assets/js/diagrams.js', 'assets/js/boards.js', 'assets/js/trial.js', 'assets/js/dates.js', 'assets/js/reading.js', 'assets/js/mtc.js', 'assets/js/data/books.js', 'assets/js/admin.js', 'assets/js/adminpage.js', 'assets/js/emails.js', 'assets/js/brand.js', 'assets/js/account.js', 'privacy.html', 'terms.html', 'assets/js/whiteboard/model.js', 'assets/js/whiteboard/render.js', 'assets/js/whiteboard/board.js', 'assets/js/whiteboard/storage.js', 'assets/js/whiteboard/export.js', 'assets/js/whiteboard/modes.js', 'assets/js/whiteboard/pdf.js', 'assets/js/data/syllabus.js', 'assets/js/gen/maths.js', 'assets/js/gen/english.js', 'assets/js/gen/vr.js', 'assets/js/gen/nvr.js', 'assets/js/legal.js', 'assets/js/library.js', 'assets/js/librarypage.js', 'assets/js/vocab.js', 'assets/js/fractions.js', 'assets/js/askhelp.js', 'assets/js/data/words.js', 'assets/js/quiz.js', 'assets/js/freecheck.js', 'assets/js/gen/maths-words.js', 'assets/js/data/bank-passages2.js', 'assets/js/data/bank-vr.js', 'assets/js/data/bank-english.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.includes('/api/')) return;
  // Network first for our own files (fresh after deploys), cache fallback when offline.
  e.respondWith(fetch(e.request).then(r => { if (r.ok && u.origin === location.origin) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request)));
});
