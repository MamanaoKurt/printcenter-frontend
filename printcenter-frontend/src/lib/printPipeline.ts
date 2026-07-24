import type { ColorMode, ManagedFile, PrintSettings } from "../types";
import { computeFit } from "./autoFit";
import { getPaperSize, orientedSize, CUSTOM_PAPER_ID } from "./paperSizes";
import { resolveContentSizeMm } from "../hooks/useContentSize";
import { loadPdf, renderPageToCanvas } from "./pdfEngine";
import { qualityToDpi } from "./quality";

const PT_PER_MM = 72 / 25.4;

export interface PageRef {
  file: ManagedFile;
  pageIndex: number; // 0-based, within that file
}

/** Turn "1-3,5" into a Set of 1-based page numbers. Empty/blank input
 *  means "all pages" (returns null so callers can distinguish that from
 *  an explicit-but-empty selection). Silently ignores malformed tokens
 *  rather than throwing, since this is a free-text field. */
export function parsePageRange(range: string, total: number): Set<number> | null {
  if (!range.trim()) return null;
  const set = new Set<number>();
  for (const part of range.split(",")) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes("-")) {
      const [a, b] = token.split("-").map((s) => parseInt(s.trim(), 10));
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        for (let i = Math.max(1, a); i <= Math.min(total, b); i++) set.add(i);
      }
    } else {
      const n = parseInt(token, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= total) set.add(n);
    }
  }
  return set;
}

/**
 * Resolve which pages, from which files, in which order, this job should
 * print -- applying page range, odd/even parity, and reverse order.
 * Multiple queued files are flattened into one continuous sequence
 * (batch printing), each filtered independently by range/parity since a
 * range like "1-3" naturally means "pages 1-3 of each document" when
 * several documents are queued together.
 */
export async function buildPageList(
  files: ManagedFile[],
  settings: PrintSettings
): Promise<PageRef[]> {
  const refs: PageRef[] = [];
  for (const file of files) {
    const total = Math.max(1, file.pageCount);
    const rangeSet = parsePageRange(settings.pageRange, total);
    for (let i = 1; i <= total; i++) {
      if (rangeSet && !rangeSet.has(i)) continue;
      if (settings.pageParity === "odd" && i % 2 === 0) continue;
      if (settings.pageParity === "even" && i % 2 !== 0) continue;
      refs.push({ file, pageIndex: i - 1 });
    }
  }
  if (settings.reverseOrder) refs.reverse();
  return refs;
}

/** Physically replicate pages for multi-copy jobs, honoring collate.
 *  Collated:     P1 P2 P3, P1 P2 P3
 *  Uncollated:   P1 P1, P2 P2, P3 P3
 *  Only used for the QZ Tray path -- see composePdfForPrinting's doc
 *  comment for why the browser fallback handles copies differently. */
export function applyCopies(refs: PageRef[], copies: number, collate: boolean): PageRef[] {
  if (copies <= 1) return refs;
  if (collate) {
    const out: PageRef[] = [];
    for (let c = 0; c < copies; c++) out.push(...refs);
    return out;
  }
  return refs.flatMap((r) => Array(copies).fill(r));
}

function loadImageEl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image for printing."));
    img.src = url;
  });
}

/** Grayscale / black-&-white are applied as a pixel pass over the
 *  rasterized page. True 1-bit B&W uses a straightforward luminance
 *  threshold -- a reasonable web-app approximation of what a print
 *  driver's own halftoning would otherwise do. */
function applyColorMode(canvas: HTMLCanvasElement, mode: ColorMode) {
  if (mode === "color") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (mode === "grayscale") {
      d[i] = d[i + 1] = d[i + 2] = lum;
    } else {
      const bw = lum > 186 ? 255 : 0; // blackwhite: hard threshold
      d[i] = d[i + 1] = d[i + 2] = bw;
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas export failed."))), "image/png")
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Compose one PDF containing exactly what should land on paper: every
 * selected page, already scaled and centered by the SAME computeFit()
 * math the on-screen preview uses, rasterized at the requested quality's
 * DPI, with color/grayscale/B&W already applied.
 *
 * This one function is what both print paths send onward -- QZ Tray
 * gets it directly as print data, and the browser fallback loads it
 * into a hidden iframe and calls print() on that. Whichever path fires,
 * what lands on paper is pixel-for-pixel the same PDF, which is what
 * makes the on-screen preview a trustworthy promise rather than a
 * best-effort approximation.
 */
export async function composePrintPdf(
  refs: PageRef[],
  settings: PrintSettings,
  onProgress?: (done: number, total: number) => void
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const out = await PDFDocument.create();
  const preset = getPaperSize(settings.paperId);
  const base =
    settings.paperId === CUSTOM_PAPER_ID && settings.customPaper
      ? settings.customPaper
      : preset ?? { widthMm: 210, heightMm: 297 };
  const paper = orientedSize(base.widthMm, base.heightMm, settings.orientation);
  const dpi = qualityToDpi(settings.quality);
  const pxPerMm = dpi / 25.4;

  const forcedScalePercent =
    settings.scaling === "custom"
      ? settings.customScalePercent
      : settings.scaling === "100"
        ? 100
        : undefined;

  for (let idx = 0; idx < refs.length; idx++) {
    const { file, pageIndex } = refs[idx];
    const content = await resolveContentSizeMm(file, pageIndex);
    const fit = computeFit({
      contentWidthMm: content.widthMm,
      contentHeightMm: content.heightMm,
      paperWidthMm: paper.widthMm,
      paperHeightMm: paper.heightMm,
      margins: settings.margins,
      fitMode: settings.fitMode,
      centerHorizontal: settings.centerHorizontal,
      centerVertical: settings.centerVertical,
      maintainAspectRatio: settings.maintainAspectRatio,
      forcedScalePercent,
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(fit.contentWidthMm * pxPerMm));
    canvas.height = Math.max(1, Math.round(fit.contentHeightMm * pxPerMm));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");

    if (file.kind === "image" && file.previewUrl) {
      const img = await loadImageEl(file.previewUrl);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } else if (file.previewUrl) {
      const buf = await fetch(file.previewUrl).then((r) => r.arrayBuffer());
      const doc = await loadPdf(buf);
      await renderPageToCanvas(doc, pageIndex + 1, canvas, canvas.width, canvas.height);
    }
    applyColorMode(canvas, settings.color);

    const pngBytes = await canvasToPngBytes(canvas);
    const pdfPage = out.addPage([paper.widthMm * PT_PER_MM, paper.heightMm * PT_PER_MM]);
    const embedded = await out.embedPng(pngBytes);
    const xPt = fit.offsetXMm * PT_PER_MM;
    // pdf-lib's coordinate origin is bottom-left; our fit math is
    // top-down, so flip the Y offset against the page height here --
    // the one place these two coordinate systems have to meet.
    const yPt = (paper.heightMm - fit.offsetYMm - fit.contentHeightMm) * PT_PER_MM;
    pdfPage.drawImage(embedded, {
      x: xPt,
      y: yPt,
      width: fit.contentWidthMm * PT_PER_MM,
      height: fit.contentHeightMm * PT_PER_MM,
    });

    onProgress?.(idx + 1, refs.length);
  }

  const bytes = await out.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

/** Print a PDF blob via a hidden iframe + the browser's native print().
 *  Used for the no-QZ fallback: since we hand the browser an actual PDF
 *  (not a live DOM snapshot), its own PDF renderer handles pagination
 *  and the OS dialog shows the true page count -- and because it's the
 *  very same composePrintPdf() output the QZ path would have sent, the
 *  browser dialog remains a faithful preview of the real thing, not a
 *  second, independently-approximated rendering. */
export function printPdfBlobViaBrowser(blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.left = "-99999px";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.src = url;
    document.body.appendChild(iframe);

    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      // Clean up well after the print dialog has had time to open --
      // revoking too early can blank the dialog on slower machines.
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
        resolve();
      }, 60_000);
    };
  });
}
