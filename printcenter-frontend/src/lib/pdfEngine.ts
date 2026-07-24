import type { PDFDocumentProxy } from "pdfjs-dist";

// pdfjs-dist is ~1MB even minified. Loading it eagerly would delay the
// very first paint for people who haven't uploaded anything yet, so we
// dynamically import it on first use and cache the loaded module -- the
// worker URL setup only needs to run once, the first time it's needed.
let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((pdfjs) => {
      // Verified directly against the installed pdfjs-dist package
      // (v4.10.x): node_modules/pdfjs-dist/build/ ships
      // pdf.worker.min.mjs. The `new URL` + import.meta.url pattern is
      // what lets Vite fingerprint and bundle the worker correctly for
      // both dev and production -- a plain string path breaks under
      // Vite because the worker file gets content-hashed on build.
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

const POINTS_PER_MM = 72 / 25.4;

export async function loadPdf(source: string | ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  const task = pdfjs.getDocument(typeof source === "string" ? source : { data: source });
  return task.promise;
}

/** Natural size of a PDF page in millimeters, at its own defined page
 *  box (no zoom applied) -- this is the "content size" the auto-fit
 *  math scales from. */
export async function getPageSizeMm(
  doc: PDFDocumentProxy,
  pageNumber: number
): Promise<{ widthMm: number; heightMm: number }> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  return {
    widthMm: viewport.width / POINTS_PER_MM,
    heightMm: viewport.height / POINTS_PER_MM,
  };
}

/** Render one page to a canvas at a given CSS pixel size. Used for both
 *  the on-screen preview and (at higher DPI) the print output. */
export async function renderPageToCanvas(
  doc: PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetWidthPx: number,
  targetHeightPx: number
): Promise<void> {
  const page = await doc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(
    targetWidthPx / baseViewport.width,
    targetHeightPx / baseViewport.height
  );
  const viewport = page.getViewport({ scale });

  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.ceil(viewport.width * dpr);
  canvas.height = Math.ceil(viewport.height * dpr);
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  await page.render({ canvasContext: ctx, viewport }).promise;
}
