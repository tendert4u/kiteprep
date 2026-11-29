// Draws whiteboard pages onto any 2D canvas context (the live board, thumbnails, PNG/PDF export).
import { triPoints } from './model.js';

export const FONT = '"Nunito", "Segoe UI", system-ui, sans-serif';
export const PAPER = '#FFFFFF';

export function drawBackground(ctx, page) {
  const { w, h, bg } = page;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.lineWidth = 1;
  if (bg === 'grid') { ctx.strokeStyle = '#D9E2F2'; grid(ctx, w, h, 40); }
  else if (bg === 'graph') {
    ctx.strokeStyle = '#E3EBF7'; grid(ctx, w, h, 10); ctx.strokeStyle = '#B9CBE8'; ctx.lineWidth = 1.4; grid(ctx, w, h, 50);
    // axes through the middle, labelled every 50px (one big square = 1 unit)
    const cx = Math.round(w / 100) * 50, cy = Math.round(h / 100) * 50; ctx.strokeStyle = '#5B6B8C'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
    ctx.fillStyle = '#5B6B8C'; ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'center';
    for (let x = cx % 50, k = -Math.floor(cx / 50); x < w; x += 50, k++) if (k && k % 2 === 0) ctx.fillText(k, x, cy + 18);
    ctx.textAlign = 'right'; for (let y = cy % 50, k = Math.floor(cy / 50); y < h; y += 50, k--) if (k && k % 2 === 0) ctx.fillText(k, cx - 6, y + 4);
  } else if (bg === 'lined') {
    ctx.strokeStyle = '#CFDCF0'; for (let y = 90; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#F2A7A7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(110, h); ctx.stroke();
  }
  ctx.restore();
}
function grid(ctx, w, h, s) { ctx.beginPath(); for (let x = s; x < w; x += s) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); } for (let y = s; y < h; y += s) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); } ctx.stroke(); }

/** Draw one item. `images` maps src → loaded image (missing images draw a placeholder). */
export function drawItem(ctx, it, images = new Map(), { faded = false } = {}) {
  ctx.save(); if (faded) ctx.globalAlpha = .25;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (it.t) {
    case 'stroke': drawStroke(ctx, it); break;
    case 'line': case 'arrow': {
      ctx.strokeStyle = it.c; ctx.lineWidth = it.w; ctx.beginPath(); ctx.moveTo(it.x1, it.y1); ctx.lineTo(it.x2, it.y2); ctx.stroke();
      if (it.t === 'arrow') { const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), L = 12 + it.w * 3; ctx.beginPath(); ctx.moveTo(it.x2 - L * Math.cos(a - .45), it.y2 - L * Math.sin(a - .45)); ctx.lineTo(it.x2, it.y2); ctx.lineTo(it.x2 - L * Math.cos(a + .45), it.y2 - L * Math.sin(a + .45)); ctx.stroke(); }
      break; }
    case 'rect': ctx.strokeStyle = it.c; ctx.lineWidth = it.w; ctx.strokeRect(Math.min(it.x1, it.x2), Math.min(it.y1, it.y2), Math.abs(it.x2 - it.x1), Math.abs(it.y2 - it.y1)); break;
    case 'ellipse': { ctx.strokeStyle = it.c; ctx.lineWidth = it.w; ctx.beginPath(); ctx.ellipse((it.x1 + it.x2) / 2, (it.y1 + it.y2) / 2, Math.abs(it.x2 - it.x1) / 2, Math.abs(it.y2 - it.y1) / 2, 0, 0, Math.PI * 2); ctx.stroke(); break; }
    case 'tri': { const q = triPoints(it); ctx.strokeStyle = it.c; ctx.lineWidth = it.w; ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.lineTo(...q[2]); ctx.closePath(); ctx.stroke(); break; }
    case 'text': { ctx.fillStyle = it.c; ctx.font = `700 ${it.s}px ${FONT}`; ctx.textBaseline = 'top'; String(it.text).split('\n').forEach((l, i) => ctx.fillText(l, it.x, it.y + i * it.s * 1.25)); break; }
    case 'image': { const img = images.get(it.src); if (img && img.width) ctx.drawImage(img, it.x, it.y, it.w, it.h); else { ctx.fillStyle = '#EEF2F8'; ctx.fillRect(it.x, it.y, it.w, it.h); ctx.fillStyle = '#7A869E'; ctx.font = `600 18px ${FONT}`; ctx.fillText('Loading image…', it.x + 16, it.y + 30); } break; }
  }
  ctx.restore();
}
function drawStroke(ctx, it) {
  const p = it.pts; ctx.strokeStyle = it.c;
  if (it.tool === 'hl') { ctx.globalAlpha *= .32; ctx.globalCompositeOperation = 'multiply'; ctx.lineCap = 'butt'; ctx.lineWidth = it.w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 3; i < p.length; i += 3) ctx.lineTo(p[i], p[i + 1]); if (p.length === 3) ctx.lineTo(p[0] + .1, p[1]); ctx.stroke(); return; }
  if (p.length === 3) { ctx.fillStyle = it.c; ctx.beginPath(); ctx.arc(p[0], p[1], it.w * (.35 + .9 * p[2]) / 2, 0, Math.PI * 2); ctx.fill(); return; }
  // pen: pressure-sensitive width, smoothed with midpoints
  for (let i = 3; i < p.length; i += 3) {
    const pr = (p[i - 1] + p[i + 2]) / 2; ctx.lineWidth = Math.max(.8, it.w * (.35 + .9 * pr));
    ctx.beginPath();
    if (i >= 6) { ctx.moveTo((p[i - 6] + p[i - 3]) / 2, (p[i - 5] + p[i - 2]) / 2); ctx.quadraticCurveTo(p[i - 3], p[i - 2], (p[i - 3] + p[i]) / 2, (p[i - 2] + p[i + 1]) / 2); }
    else { ctx.moveTo(p[i - 3], p[i - 2]); ctx.lineTo((p[i - 3] + p[i]) / 2, (p[i - 2] + p[i + 1]) / 2); }
    if (i === p.length - 3) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  }
}
export function drawPage(ctx, page, images, opts = {}) {
  drawBackground(ctx, page);
  for (const it of page.items) if (it.bg) drawItem(ctx, it, images);
  for (const it of page.items) if (!it.bg && !opts.skip?.has(it.id)) drawItem(ctx, it, images, { faded: opts.faded?.has(it.id) });
}
