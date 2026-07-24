// Central type definitions shared across the app. Keeping these in one
// file means the preview math, settings panel, and print bridge all agree
// on the exact same shapes -- a common source of "why is it misaligned"
// bugs is two components silently disagreeing on units.

export type UnitId = "mm" | "cm" | "in";

export interface PaperSize {
  id: string;
  label: string;
  /** Canonical size in millimeters, portrait orientation (width < height
   *  for everything except a couple of legacy square-ish sizes -- none
   *  here -- so width is always the shorter edge at rest). */
  widthMm: number;
  heightMm: number;
  /** Short parenthetical shown in the picker, e.g. "8.5 × 11 in". */
  hint: string;
}

export type Orientation = "portrait" | "landscape";

export type FitMode =
  | "fit-page" // contain: scale down/up to fit fully inside printable area
  | "fill-page" // cover: scale to fill printable area, may crop overflow
  | "actual-size" // 100%, no scaling
  | "shrink-oversized" // contain, but never scale up
  | "auto"; // same engine as fit-page; the "smart default"

export type MarginPreset = "default" | "none" | "narrow" | "normal" | "wide" | "custom";

export interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Unit these four numbers are expressed in. */
  unit: UnitId;
}

export type PrintQuality = "draft" | "normal" | "high" | "best";
export type ColorMode = "color" | "grayscale" | "blackwhite";
export type DuplexMode = "single" | "duplex-long" | "duplex-short";
export type PageScaling = "100" | "fit-width" | "fit-height" | "fit-paper" | "custom";

export interface PrintSettings {
  paperId: string;
  customPaper?: { widthMm: number; heightMm: number };
  orientation: Orientation;
  fitMode: FitMode;
  centerHorizontal: boolean;
  centerVertical: boolean;
  maintainAspectRatio: boolean;
  marginPreset: MarginPreset;
  margins: Margins;
  quality: PrintQuality;
  color: ColorMode;
  duplex: DuplexMode;
  copies: number;
  collate: boolean;
  reverseOrder: boolean;
  pageRange: string; // e.g. "1-3,5" or "" for all
  pageParity: "all" | "odd" | "even";
  scaling: PageScaling;
  customScalePercent: number;
  zoomPercent: number;
  printerId: string | null;
}

export type SourceKind = "pdf" | "image" | "office" | "text" | "unknown";

export interface ManagedFile {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  kind: SourceKind;
  /** Object URL (images) or blob URL for the previewable PDF -- for
   *  office docs this is filled in after server-side conversion. */
  previewUrl: string | null;
  /** True while an office file is being converted on the backend. */
  converting: boolean;
  conversionError: string | null;
  pageCount: number;
}

export interface DetectedPrinter {
  id: string;
  name: string;
  isDefault: boolean;
  status: "ready" | "unknown" | "offline";
  source: "qz" | "browser";
}

/** A computed placement for one page of content inside the printable
 *  area, in millimeters, relative to the paper's top-left corner. */
export interface FitResult {
  scaleX: number;
  scaleY: number;
  offsetXMm: number;
  offsetYMm: number;
  contentWidthMm: number;
  contentHeightMm: number;
  printableWidthMm: number;
  printableHeightMm: number;
  clipped: boolean;
}
