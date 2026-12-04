// Written guides for parents in the members' area: #/parent/guides (list) and #/parent/guides/<slug>.
// The content and its official sources are in data/parent-guides.js.
import { esc } from './util.js';
import { PARENT_GUIDES, CHECKED, guideBySlug } from './data/parent-guides.js';

const id = h => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function guidesPage(root, slug, nav = '') {
  const g = slug && guideBySlug(slug);
  if (!g) {
    root.innerHTML = `${nav}<div class="page-h"><p class="eyebrow">Kite Club guides</p><h1>📘 Guides for parents</h1>
      <p class="muted">Clear, detailed guides to the 11+, the KS2 SATs and your child’s KitePrep report. Facts are checked against official sources (GOV.UK, the Standards and Testing Agency and local council 11+ pages), listed at the end of each guide.</p></div>
      <div class="mg-cards">${PARENT_GUIDES.map(x => `<a class="card mg-card" href="#/parent/guides/${x.slug}"><span class="mg-ic" aria-hidden="true">${x.icon}</span><h2>${esc(x.title)}</h2><p class="muted sm">${x.lede}</p><span class="link">Read the guide →</span></a>`).join('')}</div>
      <p class="muted sm">Checked on ${CHECKED}. Exam dates and pass marks change every year, so always confirm them on the official page for your child’s year.</p>`;
    return;
  }
  const real = g.sources.filter(([, u]) => u);
  root.innerHTML = `${nav}<div class="mguide"><p class="sm"><a class="link" href="#/parent/guides">← All guides</a></p>
    <div class="page-h"><p class="eyebrow">Guide for parents · checked ${CHECKED}</p><h1>${g.icon} ${esc(g.title)}</h1><p class="lede">${g.lede}</p></div>
    <nav class="card mg-toc" aria-label="On this page"><b>On this page</b><ol>${g.sections.map(([h]) => `<li><a href="#/parent/guides/${g.slug}" data-to="${id(h)}">${esc(h)}</a></li>`).join('')}</ol></nav>
    ${g.sections.map(([h, html]) => `<section class="card" id="mg-${id(h)}"><h2>${esc(h)}</h2>${html}</section>`).join('')}
    <section class="card mg-src"><h2>${real.length ? 'Sources' : 'About this guide'}</h2>${real.length ? `<p class="muted sm">Every fact in this guide was checked against these official pages on ${CHECKED}. Dates and pass marks change each year.</p><ol>${real.map(([l, u]) => `<li><a class="link" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a></li>`).join('')}</ol>` : g.sources.map(([l]) => `<p class="muted">${esc(l)}</p>`).join('')}</section>
    <p class="sm"><a class="link" href="#/parent/guides">← All guides</a></p></div>`;
  // Contents links scroll within the page (the hash is the app's route, so they can't be plain #anchors).
  root.querySelectorAll('[data-to]').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById('mg-' + a.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
}
