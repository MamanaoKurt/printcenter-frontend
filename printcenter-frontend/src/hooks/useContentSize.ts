import { useEffect, useState } from "react";
import type { ManagedFile } from "../types";
import { loadPdf, getPageSizeMm } from "../lib/pdfEngine";

const PX_PER_IN_ASSUMED = 96; // standard CSS reference pixel density
const MM_PER_IN = 25.4;

export interface ContentInfo {
  widthMm: number;
  heightMm: number;
  pageCount: number;
  loading: boolean;
  error: string | null;
}

const FALLBACK: ContentInfo = {
  widthMm: 210,
  heightMm: 297,
  pageCount: 1,
  loading: false,
  error: null,
};

/** Standalone (non-hook) version used by the print pipeline, which runs
 *  outside React's render cycle. The hook below wraps this same logic
 *  so the on-screen preview and the actual print output can never
 *  disagree about a page's natural size. */
export async function resolveContentSizeMm(
  file: ManagedFile,
  pageIndex: number
): Promise<{ widthMm: number; heightMm: number }> {
  if (!file.previewUrl) return FALLBACK;
  if (file.kind === "pdf" || file.kind === "office") {
    const buf = await fetch(file.previewUrl).then((r) => r.arrayBuffer());
    const doc = await loadPdf(buf);
    return getPageSizeMm(doc, Math.min(pageIndex + 1, doc.numPages));
  }
  if (file.kind === "image") {
    return loadImageSizeMm(file.previewUrl);
  }
  return FALLBACK;
}

export function useContentSize(file: ManagedFile | null, pageIndex: number): ContentInfo {
  const [info, setInfo] = useState<ContentInfo>(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    if (!file || !file.previewUrl) {
      setInfo(FALLBACK);
      return;
    }

    setInfo((prev) => ({ ...prev, loading: true, error: null }));

    (async () => {
      try {
        if (file.kind === "pdf" || file.kind === "office") {
          const buf = await fetch(file.previewUrl!).then((r) => r.arrayBuffer());
          const doc = await loadPdf(buf);
          const size = await getPageSizeMm(doc, Math.min(pageIndex + 1, doc.numPages));
          if (!cancelled) {
            setInfo({ ...size, pageCount: doc.numPages, loading: false, error: null });
          }
        } else if (file.kind === "image") {
          const size = await loadImageSizeMm(file.previewUrl!);
          if (!cancelled) setInfo({ ...size, pageCount: 1, loading: false, error: null });
        } else {
          if (!cancelled) setInfo({ ...FALLBACK, loading: false });
        }
      } catch (err) {
        if (!cancelled) {
          setInfo({
            ...FALLBACK,
            loading: false,
            error: err instanceof Error ? err.message : "Could not read file.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file?.id, file?.previewUrl, file?.kind, pageIndex]);

  return info;
}

function loadImageSizeMm(url: string): Promise<{ widthMm: number; heightMm: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        widthMm: (img.naturalWidth / PX_PER_IN_ASSUMED) * MM_PER_IN,
        heightMm: (img.naturalHeight / PX_PER_IN_ASSUMED) * MM_PER_IN,
      });
    img.onerror = () => reject(new Error("Could not read image dimensions."));
    img.src = url;
  });
}
