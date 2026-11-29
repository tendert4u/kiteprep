// PDF uploads: PDF.js (Apache-2.0) is loaded only when a pupil uploads a PDF. Pages are rendered in the
// browser and stored as images, so the server never has to parse PDF files.
const VERSION = '3.11.174';
const BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${VERSION}`;
let loading = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return loading ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = `${BASE}/pdf.min.js`; s.crossOrigin = 'anonymous'; s.referrerPolicy = 'no-referrer';
    s.onload = () => { if (!window.pdfjsLib) return rej(new Error('PDF reader did not load')); window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.min.js`; res(window.pdfjsLib); };
    s.onerror = () => { loading = null; rej(new Error('Could not load the PDF reader. Check your connection and try again.')); };
    document.head.appendChild(s);
  });
}
/** Render up to `max` pages of a PDF file to JPEG blobs at `width` pixels wide. */
export async function pdfToImages(file, { width = 1600, max = 20, onProgress } = {}) {
  if (file.size > 25e6) throw new Error('That PDF is too big (over 25 MB).');
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const n = Math.min(pdf.numPages, max); const out = [];
  for (let i = 1; i <= n; i++) {
    const page = await pdf.getPage(i); const vp1 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: width / vp1.width });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    out.push({ blob: await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)), w: cv.width, h: cv.height }); onProgress && onProgress(i, n);
  }
  return { pages: out, total: pdf.numPages, truncated: pdf.numPages > n };
}
