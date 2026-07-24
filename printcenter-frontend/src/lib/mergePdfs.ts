// pdf-lib is imported dynamically inside mergePdfs() below (see comment there).

/**
 * Merge several PDFs (as ArrayBuffers, already in the user's chosen
 * order) into one. This runs entirely in the browser with pdf-lib --
 * no server round trip needed, since merging pages is pure computation
 * on bytes we already have locally. pdf-lib is loaded on demand since
 * merging is a less common action than a plain print.
 */
export async function mergePdfs(buffers: ArrayBuffer[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf);
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  const bytes = await merged.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
