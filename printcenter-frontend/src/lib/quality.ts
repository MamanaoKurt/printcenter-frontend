import type { PrintQuality } from "../types";

/** Single source of truth for what "Draft/Normal/High/Best" mean in
 *  actual output resolution. Used both when rasterizing pages for the
 *  composed print PDF and when configuring a QZ Tray job, so the two
 *  paths can never silently disagree on what "High" means. */
export function qualityToDpi(quality: PrintQuality): number {
  switch (quality) {
    case "draft":
      return 150;
    case "normal":
      return 300;
    case "high":
      return 600;
    case "best":
      return 1200;
  }
}
