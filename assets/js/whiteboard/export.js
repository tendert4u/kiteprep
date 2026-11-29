// Export helpers: render pages to images, and a tiny PDF writer (one JPEG per page). No dependencies.
import { drawPage } from './render.js';

/** Render a page to a canvas at `scale`, waiting for its images first. */
export async function pageCanvas(page, loadImage, scale = 1) {
  const images = new Map(); await Promise.all(page.items.filter(i => i.t === 'image').map(async i => { try { images.set(i.src, await loadImage(i.src)); } catch (e) { /* placeholder */ } }));
  const cv = document.createElement('canvas'); cv.width = Math.round(page.w * scale); cv.height = Math.round(page.h * scale);
  const ctx = cv.getContext('2d'); ctx.scale(scale, scale); drawPage(ctx, page, images); return cv;
}
export const toBlob = (cv, type = 'image/png', q = .9) => new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('Export failed')), type, q));
export function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

/**
 * Build a PDF from JPEG pages. pages: [{ jpeg: Uint8Array, w, h }] (w/h in pixels; each page keeps its aspect ratio).
 * Returns Uint8Array. Uses DCTDecode so the JPEG bytes are embedded unchanged.
 */
export function buildPdf(pages, { title = 'Studywise whiteboard' } = {}) {
  const enc = new TextEncoder(); const chunks = []; let len = 0; const offsets = [];
  const push = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
  const N = pages.length, kids = pages.map((_, i) => 3 + i * 3);
  push('%PDF-1.4\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10])); // header + binary marker
  obj(1, () => push(`<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`));
  obj(2, () => push(`<< /Type /Pages /Count ${N} /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] >>`));
  pages.forEach((p, i) => {
    const pw = 842, ph = Math.round(842 * p.h / p.w); // A4 width in points, height to the page's aspect
    const n = 3 + i * 3; const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im${i} Do Q`;
    obj(n, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`));
    obj(n + 1, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    obj(n + 2, () => { push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`); push(p.jpeg); push('\nendstream'); });
  });
  const info = 3 + N * 3; obj(info, () => push(`<< /Title (${title.replace(/[()\\]/g, '')}) /Producer (Studywise) >>`));
  const xref = len; const count = info + 1;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`); for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
export async function exportPdf(doc, loadImage, name = 'studywise-whiteboard.pdf') {
  const pages = [];
  for (const pg of doc.pages) { const cv = await pageCanvas(pg, loadImage, 1); pages.push({ jpeg: new Uint8Array(await (await toBlob(cv, 'image/jpeg', .9)).arrayBuffer()), w: cv.width, h: cv.height }); }
  download(new Blob([buildPdf(pages)], { type: 'application/pdf' }), name);
}
