// Fills the company details into the privacy policy and terms (from brand.js), and warns while any are missing.
import { BRAND, LEGAL } from './brand.js';
const missing = Object.entries(LEGAL).filter(([, v]) => !v).map(([k]) => k);
document.querySelectorAll('[data-legal]').forEach(el => { const v = LEGAL[el.dataset.legal]; el.textContent = v || `[${el.dataset.legal} to be added]`; if (!v) el.classList.add('todo'); });
document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = BRAND[el.dataset.brand]; });
document.querySelectorAll('a[data-support]').forEach(a => { a.href = 'mailto:' + BRAND.support; a.textContent = BRAND.support; });
const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
if (missing.length) document.querySelector('[data-draft]')?.removeAttribute('hidden');
