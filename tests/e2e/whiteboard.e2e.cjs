const { open, B } = require('./serve.cjs');
const fs = require('fs');
// Browser test of the whiteboard and Pip's challenge (local mode, no server needed). Run: node tests/e2e/whiteboard.e2e.cjs
// Needs Playwright with Chromium installed. Screenshots go to $SHOTS (default: the system temp folder).
const SHOTS = process.env.SHOTS || require('os').tmpdir(); fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const { b, p, errs } = await open({ acceptDownloads: true });
  const shot = n => p.screenshot({ path: `${SHOTS}/W-${n}.png` });
  const log = (...a) => console.log(...a);
  await p.goto(B + '/app.html#/login'); await p.click('[data-demo]'); await p.waitForSelector('.kidcard'); await p.waitForTimeout(1500);
  await p.goto(B + '/app.html#/parent'); await p.waitForTimeout(400); await (await p.$$('[data-enter]'))[0].click(); await p.fill('.modal input', '1234'); await p.click('.modal button.primary'); await p.waitForURL(/#\/kid/); await p.waitForTimeout(600);
  log('nav has whiteboard:', await p.$$eval('.kidnav a', a => a.map(x => x.textContent).join(' | ')));
  await p.goto(B + '/app.html#/kid/boards'); await p.waitForSelector('[data-new]'); await p.waitForTimeout(500); await shot('01-boards-empty');
  await p.click('[data-new]'); await p.waitForSelector('.wb-canvas'); await p.waitForTimeout(600);
  let box = await (await p.$('.wb-canvas')).boundingBox(); const X = f => box.x + box.width * f, Y = f => box.y + box.height * f; const fresh = async () => { await p.evaluate(() => document.querySelector('.wb-stage').scrollIntoView({ block: 'center' })); box = await (await p.$('.wb-canvas')).boundingBox(); };
  // mouse pen strokes: an L-shape
  const line = async (pts) => { await fresh(); await p.mouse.move(X(pts[0][0]), Y(pts[0][1])); await p.mouse.down(); for (const [x, y] of pts.slice(1)) await p.mouse.move(X(x), Y(y), { steps: 8 }); await p.mouse.up(); };
  await line([[.2, .2], [.2, .7], [.6, .7], [.6, .45], [.35, .45], [.35, .2], [.2, .2]]);
  // stylus stroke with pressure (synthetic pen pointer events)
  await p.evaluate(({ x0, y0, w, h }) => { const cv = document.querySelector('.wb-canvas'); const ev = (type, fx, fy, pr) => cv.dispatchEvent(new PointerEvent(type, { pointerType: 'pen', pointerId: 7, pressure: pr, clientX: x0 + w * fx, clientY: y0 + h * fy, bubbles: true, button: 0, buttons: 1 }));
    ev('pointerdown', .35, .2, .2); for (let i = 1; i <= 20; i++) ev('pointermove', .35, .2 + i * .0125, .2 + i * .035); ev('pointerup', .35, .45, .5); }, { x0: box.x, y0: box.y, w: box.width, h: box.height });
  // highlighter, shapes, colour
  await p.click('[data-color="#DC2626"]'); await p.click('[data-tool="highlighter"]'); await line([[.22, .6], [.58, .6]]);
  await p.click('[data-tool="arrow"]'); await line([[.7, .3], [.62, .4]]);
  await p.click('[data-tool="rect"]'); await line([[.7, .55], [.85, .75]]);
  await p.click('[data-tool="ellipse"]'); await line([[.72, .1], [.9, .25]]);
  // text with maths keys
  await p.click('[data-tool="text"]'); await fresh(); await p.mouse.click(X(.66), Y(.82)); await p.waitForSelector('.wb-text:not([hidden])', { timeout: 3000 });
  await p.keyboard.type('A = 8 '); await p.click('.wb-keys [data-key="×"]'); await p.keyboard.type(' 10 = 80 cm'); await p.click('.wb-keys [data-key="²"]'); await p.keyboard.press('Enter');
    await p.waitForTimeout(300); await shot('02-drawn');
  const status1 = await p.textContent('.wb-status'); await p.waitForTimeout(1800); const status2 = await p.textContent('.wb-status'); log('status:', status1, '→', status2);
  // undo / redo
  await p.keyboard.press('Control+z'); await p.waitForTimeout(150); const undone = await p.evaluate(() => !document.querySelector('[data-act="redo"]').disabled); await p.keyboard.press('Control+y'); log('undo enables redo:', undone);
  // eraser removes the ellipse
  await p.click('[data-tool="eraser"]'); await line([[.81, .1], [.81, .14]]);
  // pages + background + zoom
  await p.click('[data-act="addpage"]'); await p.selectOption('[data-bg]', 'graph'); await p.waitForTimeout(200); await p.click('[data-tool="pen"]'); await p.click('[data-color="#2563EB"]'); await line([[.3, .7], [.45, .45], [.6, .3]]);
  await p.click('[data-act="zin"]'); await p.click('[data-act="zin"]'); log('zoom:', await p.textContent('[data-zoom]')); await shot('03-graph-page-zoomed'); await p.click('[data-act="fit"]');
  log('pages:', await p.$$eval('.wb-pg', a => a.length));
  // image upload
  const png = require('path').resolve(__dirname, '../../assets/icons/icon-192.png'); await p.setInputFiles('[data-upload]', png); await p.waitForTimeout(1200); await shot('04-image');
  // export PNG and PDF
  const [d1] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="png"]')]); const f1 = await d1.path(); log('PNG export:', d1.suggestedFilename(), fs.statSync(f1).size, 'bytes', fs.readFileSync(f1).slice(1, 4).toString());
  const [d2] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="pdf"]')]); const f2 = await d2.path(); const pdf = fs.readFileSync(f2); log('PDF export:', d2.suggestedFilename(), pdf.length, 'bytes', pdf.slice(0, 8).toString(), 'pages', (pdf.toString('latin1').match(/\/Type \/Page /g) || []).length);
  fs.copyFileSync(f2, SHOTS + '/W-export.pdf');
  await p.waitForTimeout(1800); log('status after edits:', await p.textContent('.wb-status'));
  // reload: board persisted (IndexedDB)
  const url = p.url(); await p.reload(); await p.waitForSelector('.wb-canvas'); await p.waitForTimeout(800); log('after reload pages:', await p.$$eval('.wb-pg', a => a.length), 'url same:', p.url() === url);
  await p.goto(B + '/app.html#/kid/boards'); await p.waitForSelector('.bcard'); await p.waitForTimeout(400); log('history cards:', await p.$$eval('.bcard b', a => a.map(x => x.textContent))); await shot('05-history');

  // Lesson video → Pip's challenge → Check my working (practice checker, no server)
  await p.goto(B + '/app.html#/kid/topic/m-area'); await p.waitForTimeout(500); await p.click('[data-watch]'); await p.waitForSelector('.vplayer');
  for (let k = 0; k < 30; k++) { const t = await p.textContent('.vscene-t'); if (/Your turn/.test(t)) break; await p.click('.vnext'); await p.waitForTimeout(80); }
  await p.waitForTimeout(1200); log('challenge scene CTA visible:', await p.$eval('.vcta', e => !e.hidden)); await shot('06-video-challenge');
  const chalPrompt = await p.textContent('.vshow .v-qp');
  await p.click('.vcta'); await p.waitForSelector('.chal .wb-canvas'); await p.waitForTimeout(700);
  log('challenge page has same question:', (await p.textContent('.chal-q .prompt')).trim() === chalPrompt.trim());
  const cb = await (await p.$('.chal .wb-canvas')).boundingBox(); await p.mouse.move(cb.x + 100, cb.y + 100); await p.mouse.down(); await p.mouse.move(cb.x + 300, cb.y + 200, { steps: 10 }); await p.mouse.up();
  const hasInput = !!(await p.$('[data-ans]'));
  if (hasInput) await p.fill('[data-ans]', '1'); else await p.click('[data-ch="0"]');
  await p.click('[data-check]'); await p.waitForSelector('.chal-res'); await p.waitForTimeout(300);
  log('wrong-ish check →', (await p.textContent('.chal-res .chip')).trim(), '| hint shown:', !!(await p.$('.chal-res >> text=Hint')));
  await shot('07-challenge-result');
  // the stored question's answer, from the board context in IndexedDB
  const realAns = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('studywise-boards'); r.onsuccess = () => { const t = r.result.transaction('boards').objectStore('boards').getAll(); t.onsuccess = () => { const ch = t.result.filter(x => x.context?.kind === 'challenge').sort((a, b) => b.created - a.created)[0]; res(ch.context.question.answer); }; }; }));
  if (hasInput) { await p.fill('[data-ans]', String(realAns)); } else { const i = await p.$$eval('[data-ch]', (bs, a) => bs.findIndex(x => x.textContent === a), String(realAns)); await p.click(`[data-ch="${i}"]`); }
  await p.click('[data-check]'); await p.waitForTimeout(500); log('correct check →', (await p.textContent('.chal-res .chip')).trim());
  await shot('08-challenge-correct');
  const mis = await p.evaluate(async () => { const st = await import('/assets/js/store.js'); const c = st.activeChild(); const t = c.model.topics['m-area']; return { recentModes: t.recent.slice(-2).map(r => r.mo), mis: Object.keys(t.mis || {}) }; });
  log('learner model:', JSON.stringify(mis));
  // parent read-only view
  const kidId = await p.evaluate(async () => { const st = await import('/assets/js/store.js'); const id = st.activeChild().id; st.exitChild(); return id; });
  await p.goto(B + '/app.html#/parent'); await p.waitForTimeout(300);
  await p.goto(B + `/app.html#/parent/child/${kidId}/boards`); await p.waitForTimeout(500);
  await shot('09a-parent'); const pc = await p.$$eval('.bcard', a => a.length); log('parent sees boards:', pc, p.url());
  if (pc) { await p.click('.bcard'); await p.waitForSelector('.wb-canvas'); await p.waitForTimeout(500); log('parent tools:', await p.$$eval('[data-tool]', a => a.map(x => x.dataset.tool).join(',')), '| status:', await p.textContent('.wb-status')); await shot('09-parent-readonly'); }
  // tablet layout
  await p.setViewportSize({ width: 820, height: 1180 }); await p.goto(B + '/app.html#/kid/boards'); await p.waitForTimeout(300);
  console.log('ERRORS:\n' + (errs.join('\n') || 'none')); await b.close();
})().catch(e => { console.error('FATAL', e.stack); process.exit(1); });
