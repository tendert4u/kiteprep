// Builds the KitePrep 11+ practice papers as PDFs: for each subject, 10 papers, each with a question booklet
// and a separate answers-and-worked-solutions booklet. Everything is generated from original templates and
// original passages in this folder (nothing is copied from any published paper).
//   node tools/papers/build.mjs              all subjects
//   node tools/papers/build.mjs maths 3      one subject, one paper (handy while checking)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// Playwright is used only by this offline build script, not by the site; it is resolved from the global install.
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;
import { footer } from './lib.mjs';

const SUBJECTS = {
  maths: () => import('./maths.mjs'),
  english: () => import('./english.mjs'),
  vr: () => import('./vr.mjs'),
  nvr: () => import('./nvr.mjs'),
};
const [only, onlyNo] = process.argv.slice(2);
const OUT = new URL('../../papers/', import.meta.url).pathname;

const browser = await chromium.launch();
const page = await browser.newPage();
async function pdf(html, file, label) {
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: file, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: footer(label), margin: { top: '16mm', bottom: '18mm', left: '17mm', right: '17mm' } });
}

for (const [key, load] of Object.entries(SUBJECTS)) {
  if (only && only !== key) continue;
  const mod = await load();
  mkdirSync(OUT + key, { recursive: true });
  for (let no = 1; no <= 10; no++) {
    if (onlyNo && +onlyNo !== no) continue;
    const p = mod.paper(no);
    const base = `${OUT}${key}/KitePrep-11plus-${mod.NAME.replace(/\s+/g, '-')}-Paper-${String(no).padStart(2, '0')}`;
    await pdf(p.questions, `${base}.pdf`, `KitePrep 11+ ${mod.NAME} · Practice Paper ${no} · Question booklet`);
    await pdf(p.answers, `${base}-Answers.pdf`, `KitePrep 11+ ${mod.NAME} · Practice Paper ${no} · ${mod.ANSWERS || 'Answers and worked solutions'}`);
    console.log(`${key} ${no}: ${p.count} questions, ${p.marks} marks`);
  }
}
await browser.close();
