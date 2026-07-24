import type { FitMode, FitResult, Margins } from "../types";
import { toMm } from "./units";

const EPSILON_MM = 0.05;

/**
 * Compute exactly where one page of content should sit on the paper.
 *
 * The core idea that keeps output from ever drifting off-center or
 * clipping unexpectedly: we never think in terms of "paper size" alone.
 * We first subtract the margins to get the *printable area*, solve the
 * scale/offset problem entirely inside that smaller rectangle, and only
 * then add the top/left margin back on to get the final position on the
 * physical page. That means centering is always centering *within the
 * printable area*, and a wide left margin can never accidentally push
 * content past the right edge -- the math has no path to that outcome.
 */
export function computeFit(params: {
  contentWidthMm: number;
  contentHeightMm: number;
  paperWidthMm: number;
  paperHeightMm: number;
  margins: Margins;
  fitMode: FitMode;
  centerHorizontal: boolean;
  centerVertical: boolean;
  maintainAspectRatio: boolean;
  /** Only used when fitMode is not one of the standard modes -- lets the
   *  "Custom %" page-scaling control drive the same pipeline. */
  forcedScalePercent?: number;
}): FitResult {
  const {
    contentWidthMm,
    contentHeightMm,
    paperWidthMm,
    paperHeightMm,
    margins,
    fitMode,
    centerHorizontal,
    centerVertical,
    maintainAspectRatio,
    forcedScalePercent,
  } = params;

  const marginTopMm = toMm(margins.top, margins.unit);
  const marginBottomMm = toMm(margins.bottom, margins.unit);
  const marginLeftMm = toMm(margins.left, margins.unit);
  const marginRightMm = toMm(margins.right, margins.unit);

  const printableWidthMm = Math.max(0, paperWidthMm - marginLeftMm - marginRightMm);
  const printableHeightMm = Math.max(0, paperHeightMm - marginTopMm - marginBottomMm);

  const safeContentW = Math.max(contentWidthMm, 0.001);
  const safeContentH = Math.max(contentHeightMm, 0.001);

  const containScale = Math.min(
    printableWidthMm / safeContentW,
    printableHeightMm / safeContentH
  );
  const coverScale = Math.max(
    printableWidthMm / safeContentW,
    printableHeightMm / safeContentH
  );

  let scaleX: number;
  let scaleY: number;

  if (forcedScalePercent != null) {
    scaleX = scaleY = forcedScalePercent / 100;
  } else {
    switch (fitMode) {
      case "actual-size":
        scaleX = scaleY = 1;
        break;
      case "shrink-oversized":
        // Never enlarge -- only step down when the content is bigger
        // than the printable area.
        scaleX = scaleY = Math.min(1, containScale);
        break;
      case "fill-page":
        if (maintainAspectRatio) {
          scaleX = scaleY = coverScale;
        } else {
          // No aspect lock: stretch each axis independently so the
          // content exactly fills the printable rectangle.
          scaleX = printableWidthMm / safeContentW;
          scaleY = printableHeightMm / safeContentH;
        }
        break;
      case "fit-page":
      case "auto":
      default:
        // "Auto Scale" uses the same contain math as "Fit to Page" --
        // it's the smart default because it guarantees nothing is ever
        // clipped, while still using the full page when possible.
        scaleX = scaleY = containScale;
        break;
    }
  }

  const displayWidthMm = safeContentW * scaleX;
  const displayHeightMm = safeContentH * scaleY;

  const offsetXInPrintable = centerHorizontal
    ? (printableWidthMm - displayWidthMm) / 2
    : 0;
  const offsetYInPrintable = centerVertical
    ? (printableHeightMm - displayHeightMm) / 2
    : 0;

  const clipped =
    displayWidthMm > printableWidthMm + EPSILON_MM ||
    displayHeightMm > printableHeightMm + EPSILON_MM;

  return {
    scaleX,
    scaleY,
    // Final position measured from the physical page's top-left corner:
    // margin + (possibly negative, if clipped/off-center) offset within
    // the printable area.
    offsetXMm: marginLeftMm + offsetXInPrintable,
    offsetYMm: marginTopMm + offsetYInPrintable,
    contentWidthMm: displayWidthMm,
    contentHeightMm: displayHeightMm,
    printableWidthMm,
    printableHeightMm,
    clipped,
  };
}
