import type { UnitId } from "../types";

// Millimeters are the app's canonical unit (see paperSizes.ts). These
// helpers convert to/from the two units users actually type in.
const MM_PER_IN = 25.4;
const MM_PER_CM = 10;

export function toMm(value: number, unit: UnitId): number {
  switch (unit) {
    case "mm":
      return value;
    case "cm":
      return value * MM_PER_CM;
    case "in":
      return value * MM_PER_IN;
  }
}

export function fromMm(mm: number, unit: UnitId): number {
  switch (unit) {
    case "mm":
      return mm;
    case "cm":
      return mm / MM_PER_CM;
    case "in":
      return mm / MM_PER_IN;
  }
}

export function formatMm(mm: number, unit: UnitId, digits = 1): string {
  return `${fromMm(mm, unit).toFixed(digits)} ${unit}`;
}

export const UNIT_LABELS: Record<UnitId, string> = {
  mm: "mm",
  cm: "cm",
  in: "in",
};

/** Margin presets, expressed in millimeters so they apply consistently
 *  regardless of the paper size or the unit the user has selected. */
export const MARGIN_PRESETS_MM: Record<
  "none" | "narrow" | "normal" | "wide",
  { top: number; bottom: number; left: number; right: number }
> = {
  none: { top: 0, bottom: 0, left: 0, right: 0 },
  narrow: { top: 6.35, bottom: 6.35, left: 6.35, right: 6.35 }, // 0.25 in
  normal: { top: 19.05, bottom: 19.05, left: 19.05, right: 19.05 }, // 0.75 in
  wide: { top: 25.4, bottom: 25.4, left: 50.8, right: 50.8 }, // 1 in / 2 in
};
