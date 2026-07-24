import type { PrintSettings } from "../types";
import { fromMm } from "./units";
import { getPaperSize, orientedSize, CUSTOM_PAPER_ID } from "./paperSizes";

/**
 * The zero-install printing path. Every browser can do this with no
 * extra software: we inject a <style> tag that sets @page size to the
 * chosen paper (so the OS print dialog's "paper size" already matches
 * what we previewed), point the browser at a hidden #print-root node
 * containing just the already-fitted content, and call window.print().
 *
 * Copies, duplex, and color are then whatever the OS print dialog
 * offers for the selected printer -- we can't force those silently
 * without QZ Tray/PrintNode, but we DO pre-fill count where the
 * platform allows it isn't reliably scriptable, so this stays a manual
 * (but fully functional) path rather than pretending otherwise.
 */
export function buildPageCss(settings: PrintSettings): string {
  const preset = getPaperSize(settings.paperId);
  const base = settings.paperId === CUSTOM_PAPER_ID && settings.customPaper
    ? settings.customPaper
    : preset ?? { widthMm: 210, heightMm: 297 };

  const { widthMm, heightMm } = orientedSize(
    base.widthMm,
    base.heightMm,
    settings.orientation
  );

  const widthIn = fromMm(widthMm, "in").toFixed(3);
  const heightIn = fromMm(heightMm, "in").toFixed(3);

  return `
    @page {
      size: ${widthIn}in ${heightIn}in;
      margin: 0; /* we position content ourselves, see FitResult offsets */
    }
  `;
}

let injectedStyleEl: HTMLStyleElement | null = null;

export function applyPrintPageStyle(css: string) {
  if (!injectedStyleEl) {
    injectedStyleEl = document.createElement("style");
    injectedStyleEl.setAttribute("data-print-page-style", "true");
    document.head.appendChild(injectedStyleEl);
  }
  injectedStyleEl.textContent = css;
}

export function triggerBrowserPrint(settings: PrintSettings) {
  applyPrintPageStyle(buildPageCss(settings));
  // Give the browser a tick to apply the injected @page rule before the
  // dialog opens -- some engines snapshot layout synchronously.
  requestAnimationFrame(() => window.print());
}
