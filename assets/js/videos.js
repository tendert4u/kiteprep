// Kite Club videos in the members' area: the KitePrep YouTube channel's (unlisted) videos, played inside the site so
// children never need to visit YouTube. Nothing is loaded from YouTube until someone presses play, and then only from
// youtube-nocookie.com (privacy-enhanced mode). The list is in data/videos.js; entries without a video id are placeholders.
import { esc } from './util.js';
import { $, $$ } from './ui.js';
import { PLAYLISTS, VIDEOS, YT_CHANNEL, validYt } from './data/videos.js';
import { CREW } from './crew.js';

const ready = v => validYt(v.yt);

/** Plays one video in a dialog. Esc, the ✕ button or a click outside closes it (and stops the video). */
export function playYouTube(v) {
  const el = document.createElement('div'); el.className = 'vmodal';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', v.title);
  el.innerHTML = `<div class="vplayer"><div class="vtop"><b>🎬 ${esc(v.title)}</b><button class="vx" aria-label="Close video">✕</button></div>
    <div class="ytframe"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?rel=0&amp;playsinline=1&amp;autoplay=1&amp;cc_load_policy=1"
      title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>`;
  const back = document.activeElement;
  const close = () => { el.remove(); document.removeEventListener('keydown', key); if (!$('.modal') && !$('.vmodal')) document.body.classList.remove('noscroll'); back?.focus?.(); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.onclick = e => { if (e.target === el) close(); };
  document.body.appendChild(el); document.body.classList.add('noscroll');
  $('.vx', el).onclick = close; document.addEventListener('keydown', key); $('.vx', el).focus();
}

/**
 * The videos page. kid: a pupil (only children's playlists; starts on videos for their school year). Otherwise the
 * parent view, which also shows the parents' guides and how the videos work.
 */
export function videosPage(root, { kid = null, nav = '' } = {}) {
  const lists = PLAYLISTS.filter(p => !kid || p.for === 'kids');
  const all = VIDEOS.filter(v => lists.some(p => p.id === v.playlist));
  const live = all.filter(ready).length;
  const state = { list: 'all', mine: !!kid };
  const card = v => { const p = PLAYLISTS.find(x => x.id === v.playlist), ok = ready(v), yrs = v.years.length > 1 ? `Years ${v.years[0]}–${v.years.at(-1)}` : `Year ${v.years[0]}`;
    return `<article class="ytcard${p.subject ? ' s-' + p.subject : ''}${ok ? '' : ' soon'}">
      <div class="ytthumb" aria-hidden="true"><span>${p.icon}</span><small>${esc(CREW[p.tutor]?.name || 'Pip')}</small></div>
      <div class="ytbody"><h3>${esc(v.title)}</h3><p class="muted sm">${v.note ? esc(v.note) : yrs}${v.length ? ` · ${esc(v.length)}` : v.minutes ? ` · about ${v.minutes} min` : ''}</p>
        <div class="ytacts">${ok ? `<button class="btn primary sm" data-play="${esc(v.yt)}">▶ Watch</button>` : `<span class="chip c-new">${v.guide ? 'Video coming soon' : 'Coming soon'}</span>`}${v.guide && !kid ? `<a class="btn sm" href="#/parent/guides/${esc(v.guide)}">📘 Read the guide</a>` : ''}</div></div></article>`; };
  const draw = () => {
    const shown = all.filter(v => (state.list === 'all' || v.playlist === state.list) && (!state.mine || v.years.includes(+kid.year)));
    const groups = lists.filter(p => state.list === 'all' || p.id === state.list).map(p => [p, shown.filter(v => v.playlist === p.id)]).filter(([, vs]) => vs.length);
    $('[data-vlist]', root).innerHTML = groups.length ? groups.map(([p, vs]) => `<section class="card"><h2>${p.icon} ${esc(p.name)}</h2><div class="ytgrid">${vs.map(card).join('')}</div></section>`).join('')
      : `<section class="card"><p class="muted">No videos here for Year ${esc(kid?.year)} yet. Try “All years”.</p></section>`;
    $$('[data-pl]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pl === state.list)));
    $$('[data-play]', root).forEach(b => b.onclick = () => playYouTube(all.find(v => v.yt === b.dataset.play)));
  };
  root.innerHTML = `${nav}<div class="page-h"><p class="eyebrow">Kite Club videos</p><h1>🎬 Videos</h1>
    <p class="muted">${kid ? 'Short lessons from Pip and friends. Watch one, then try the topic in your lessons.' : `Short video lessons from the KitePrep tutors, plus guides for parents. They are only shown here in the members’ area, so your child can watch them without going to YouTube.`}</p></div>
    ${!kid && live < all.length ? `<div class="banner"><div><b>${live ? 'More videos on the way.' : 'Not connected yet.'}</b> ${live ? `${all.length - live} of these videos are` : 'These videos are'} placeholders until they’re published on the KitePrep YouTube channel, so they show as “Coming soon”.</div></div>` : ''}
    <div class="ytfilters" role="group" aria-label="Playlists"><button class="chip" data-pl="all">All</button>${lists.map(p => `<button class="chip" data-pl="${p.id}">${p.icon} ${esc(p.name.replace(/ with .*/, ''))}</button>`).join('')}
      ${kid ? `<label class="chk ytyear"><input type="checkbox" data-mine checked> Just Year ${esc(kid.year)}</label>` : ''}</div>
    <div data-vlist></div>
    ${kid ? '' : `<section class="card"><h3>About these videos</h3><ul class="muted sm">
      <li>Videos play inside KitePrep using YouTube’s privacy-enhanced mode. Nothing loads from YouTube until you press <b>Watch</b>.</li>
      <li>Children’s lessons are marked “made for kids” on YouTube, so there are no comments or personalised adverts.</li>
      <li>The videos are unlisted: they don’t show up in YouTube searches.${YT_CHANNEL.url ? ` You can also find them on <a class="link" href="${esc(YT_CHANNEL.url)}" target="_blank" rel="noopener">the KitePrep channel</a>.` : ''}</li></ul></section>`}`;
  $$('[data-pl]', root).forEach(b => b.onclick = () => { state.list = b.dataset.pl; draw(); });
  const mine = $('[data-mine]', root); if (mine) mine.onchange = () => { state.mine = mine.checked; draw(); };
  draw();
}
