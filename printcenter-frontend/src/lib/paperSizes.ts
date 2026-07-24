import type { PaperSize } from "../types";

// Canonical paper sizes in millimeters (portrait). Millimeters are the
// single source of truth for every size in the app; inch-based sizes
// (Letter, Legal, etc.) are converted once here so the rest of the code
// never has to reason about mixed units.
const IN_TO_MM = 25.4;

export const PAPER_SIZES: PaperSize[] = [
  { id: "a5", label: "A5", widthMm: 148, heightMm: 210, hint: "148 × 210 mm" },
  { id: "a4", label: "A4", widthMm: 210, heightMm: 297, hint: "210 × 297 mm" },
  { id: "a3", label: "A3", widthMm: 297, heightMm: 420, hint: "297 × 420 mm" },
  {
    id: "letter",
    label: "Letter",
    widthMm: 8.5 * IN_TO_MM,
    heightMm: 11 * IN_TO_MM,
    hint: "8.5 × 11 in",
  },
  {
    id: "legal",
    label: "Legal",
    widthMm: 8.5 * IN_TO_MM,
    heightMm: 14 * IN_TO_MM,
    hint: "8.5 × 14 in",
  },
  {
    id: "executive",
    label: "Executive",
    widthMm: 7.25 * IN_TO_MM,
    heightMm: 10.5 * IN_TO_MM,
    hint: "7.25 × 10.5 in",
  },
  {
    id: "short-bond",
    label: "Short Bond Paper",
    widthMm: 8.5 * IN_TO_MM,
    heightMm: 11 * IN_TO_MM,
    hint: "8.5 × 11 in",
  },
  {
    id: "long-bond",
    label: "Long Bond Paper",
    widthMm: 8.5 * IN_TO_MM,
    heightMm: 13 * IN_TO_MM,
    hint: "8.5 × 13 in",
  },
  { id: "f4", label: "F4", widthMm: 215, heightMm: 330, hint: "215 × 330 mm" },
  {
    id: "tabloid",
    label: "Tabloid",
    widthMm: 11 * IN_TO_MM,
    heightMm: 17 * IN_TO_MM,
    hint: "11 × 17 in",
  },
];

export const CUSTOM_PAPER_ID = "custom";

export function getPaperSize(id: string): PaperSize | undefined {
  return PAPER_SIZES.find((p) => p.id === id);
}

/** Return {widthMm, heightMm} rotated for the given orientation. Every
 *  preset above is stored portrait; landscape just swaps the two edges,
 *  so orientation logic lives in exactly one place. */
export function orientedSize(
  widthMm: number,
  heightMm: number,
  orientation: "portrait" | "landscape"
): { widthMm: number; heightMm: number } {
  const isPortraitStored = widthMm <= heightMm;
  const wantsPortrait = orientation === "portrait";
  if (isPortraitStored === wantsPortrait) return { widthMm, heightMm };
  return { widthMm: heightMm, heightMm: widthMm };
}
