import { useEffect, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  FileQuestion,
} from "lucide-react";
import type { ManagedFile, PrintSettings } from "../types";
import { computeFit } from "../lib/autoFit";
import { getPaperSize, orientedSize, CUSTOM_PAPER_ID } from "../lib/paperSizes";
import { useContentSize } from "../hooks/useContentSize";
import { RegistrationMark } from "./RegistrationMark";
import { loadPdf, renderPageToCanvas } from "../lib/pdfEngine";

const ZOOM_STEPS = [25, 50, 75, 100, 125, 150, 200];

export function PreviewPanel({
  file,
  settings,
  onZoomChange,
}: {
  file: ManagedFile | null;
  settings: PrintSettings;
  onZoomChange: (percent: number) => void;
}) {
  const [pageIndex, setPageIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [viewportPxPerMm, setViewportPxPerMm] = useState(2.2);

  const content = useContentSize(file, pageIndex);

  const paperPreset = getPaperSize(settings.paperId);
  const basePaper =
    settings.paperId === CUSTOM_PAPER_ID && settings.customPaper
      ? settings.customPaper
      : paperPreset ?? { widthMm: 210, heightMm: 297 };
  const paper = orientedSize(basePaper.widthMm, basePaper.heightMm, settings.orientation);

  const forcedScalePercent =
    settings.scaling === "custom"
      ? settings.customScalePercent
      : settings.scaling === "100"
        ? 100
        : undefined;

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

  // Fit the paper into the available viewport space, then apply the
  // user's zoom percentage on top of that base scale.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const padding = 64;
      const availW = el.clientWidth - padding;
      const availH = el.clientHeight - padding;
      const base = Math.min(availW / paper.widthMm, availH / paper.heightMm);
      setViewportPxPerMm(Math.max(0.5, base));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [paper.widthMm, paper.heightMm]);

  const pxPerMm = viewportPxPerMm * (settings.zoomPercent / 100);
  const pageWidthPx = paper.widthMm * pxPerMm;
  const pageHeightPx = paper.heightMm * pxPerMm;

  // Render the current page into the canvas at the fitted size.
  useEffect(() => {
    if (!file || file.kind === "image" || !file.previewUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const buf = await fetch(file.previewUrl!).then((r) => r.arrayBuffer());
        const doc = await loadPdf(buf);
        if (cancelled || !canvasRef.current) return;
        await renderPageToCanvas(
          doc,
          Math.min(pageIndex + 1, doc.numPages),
          canvasRef.current,
          fit.contentWidthMm * pxPerMm,
          fit.contentHeightMm * pxPerMm
        );
      } catch {
        /* surfaced via content.error already */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file?.id, file?.previewUrl, pageIndex, fit.contentWidthMm, fit.contentHeightMm, pxPerMm]);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.();
      setFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const showClipWarning = fit.clipped && settings.fitMode === "actual-size";

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-paper-100 dark:bg-ink-950">
      {/* Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-ink-800">
        <div className="flex items-center gap-1">
          <button
            disabled={pageIndex === 0}
            aria-label="Previous page"
            onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
            className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-ink-800"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[72px] text-center font-mono text-xs tabular text-slate-500">
            {content.pageCount > 0 ? `${pageIndex + 1} / ${content.pageCount}` : "—"}
          </span>
          <button
            disabled={pageIndex >= content.pageCount - 1}
            aria-label="Next page"
            onClick={() => setPageIndex((p) => Math.min(content.pageCount - 1, p + 1))}
            className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-ink-800"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onZoomChange(Math.max(25, ZOOM_STEPS[0]))}
            aria-label="Zoom out"
            disabled={settings.zoomPercent <= 25}
            className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-ink-800"
          >
            <ZoomOut size={15} />
          </button>
          <select
            value={settings.zoomPercent}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="rounded border border-slate-200 bg-white px-1.5 py-1 font-mono text-xs tabular text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
          >
            {ZOOM_STEPS.map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>
          <button
            onClick={() =>
              onZoomChange(ZOOM_STEPS.find((z) => z > settings.zoomPercent) ?? 200)
            }
            aria-label="Zoom in"
            disabled={settings.zoomPercent >= 200}
            className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-ink-800"
          >
            <ZoomIn size={15} />
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen preview"}
            className="ml-1 flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-ink-800"
            title="Fullscreen preview"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      {showClipWarning && (
        <div className="flex items-center gap-2 border-b border-registration-100 bg-registration-100 px-4 py-1.5 text-xs text-registration-600">
          <AlertTriangle size={13} />
          Content extends past the printable area at actual size — switch to "Fit to
          Page" or "Shrink Oversized" to avoid clipping.
        </div>
      )}

      {/* Canvas viewport */}
      <div
        ref={containerRef}
        className="relative flex flex-1 items-center justify-center overflow-auto bg-blueprint-grid bg-grid p-8 dark:bg-ink-950"
      >
        {!file ? (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <FileQuestion size={32} strokeWidth={1.5} />
            <p className="text-sm">Upload a file to see its print preview</p>
          </div>
        ) : (
          <div
            className="relative shrink-0 overflow-hidden bg-white shadow-floating"
            style={{ width: pageWidthPx, height: pageHeightPx }}
          >
            <div
              className="absolute"
              style={{
                left: fit.offsetXMm * pxPerMm,
                top: fit.offsetYMm * pxPerMm,
                width: fit.contentWidthMm * pxPerMm,
                height: fit.contentHeightMm * pxPerMm,
              }}
            >
              {file.kind === "image" ? (
                <img
                  ref={imgRef}
                  src={file.previewUrl ?? undefined}
                  alt=""
                  className="h-full w-full object-fill"
                  draggable={false}
                />
              ) : (
                <canvas ref={canvasRef} className="h-full w-full" />
              )}
            </div>

            {/* Registration marks: the signature element, doubling as a
                literal cue for exact page placement. */}
            <RegistrationMark className="left-0 top-0 -translate-x-1/2 -translate-y-1/2" />
            <RegistrationMark className="right-0 top-0 translate-x-1/2 -translate-y-1/2" />
            <RegistrationMark className="bottom-0 left-0 -translate-x-1/2 translate-y-1/2" />
            <RegistrationMark className="bottom-0 right-0 translate-x-1/2 translate-y-1/2" />
          </div>
        )}
      </div>

      {/* Page thumbnails strip */}
      {file && content.pageCount > 1 && (
        <div className="flex h-16 shrink-0 items-center gap-2 overflow-x-auto border-t border-slate-200 bg-white px-3 dark:border-ink-800 dark:bg-ink-900">
          {Array.from({ length: content.pageCount }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPageIndex(i)}
              className={`flex h-11 w-8 shrink-0 items-center justify-center rounded border text-[10px] font-mono tabular transition-colors ${
                i === pageIndex
                  ? "border-signal-500 bg-signal-100 text-signal-600"
                  : "border-slate-200 bg-paper-50 text-slate-400 hover:border-slate-300 dark:border-ink-700 dark:bg-ink-950"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
