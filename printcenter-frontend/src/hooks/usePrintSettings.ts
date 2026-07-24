import { useReducer } from "react";
import type { PrintSettings, MarginPreset } from "../types";
import { MARGIN_PRESETS_MM } from "../lib/units";

export const DEFAULT_SETTINGS: PrintSettings = {
  paperId: "a4",
  orientation: "portrait",
  fitMode: "auto",
  centerHorizontal: true,
  centerVertical: true,
  maintainAspectRatio: true,
  marginPreset: "normal",
  margins: { ...MARGIN_PRESETS_MM.normal, unit: "mm" },
  quality: "normal",
  color: "color",
  duplex: "single",
  copies: 1,
  collate: true,
  reverseOrder: false,
  pageRange: "",
  pageParity: "all",
  scaling: "100",
  customScalePercent: 100,
  zoomPercent: 100,
  printerId: null,
};

type Action =
  | { type: "patch"; value: Partial<PrintSettings> }
  | { type: "set-margin-preset"; preset: MarginPreset }
  | { type: "reset" };

function reducer(state: PrintSettings, action: Action): PrintSettings {
  switch (action.type) {
    case "patch":
      return { ...state, ...action.value };
    case "set-margin-preset": {
      if (action.preset === "custom" || action.preset === "default") {
        return { ...state, marginPreset: action.preset };
      }
      return {
        ...state,
        marginPreset: action.preset,
        margins: { ...MARGIN_PRESETS_MM[action.preset], unit: state.margins.unit },
      };
    }
    case "reset":
      return DEFAULT_SETTINGS;
  }
}

export function usePrintSettings() {
  return useReducer(reducer, DEFAULT_SETTINGS);
}
