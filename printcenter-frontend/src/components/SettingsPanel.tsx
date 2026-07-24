import { useState } from "react";
import { Printer as PrinterIcon, RectangleHorizontal, RectangleVertical } from "lucide-react";
import type { PrintSettings, UnitId } from "../types";
import { PAPER_SIZES, CUSTOM_PAPER_ID } from "../lib/paperSizes";
import { Section, Segmented, LabeledNumber } from "./SettingsPrimitives";
import { PrinterSelect } from "./PrinterSelect";
import { toMm, fromMm } from "../lib/units";

export function SettingsPanel({
  settings,
  onPatch,
  onSetMarginPreset,
  onPrint,
  printDisabled,
}: {
  settings: PrintSettings;
  onPatch: (patch: Partial<PrintSettings>) => void;
  onSetMarginPreset: (preset: PrintSettings["marginPreset"]) => void;
  onPrint: () => void;
  printDisabled: boolean;
}) {
  const [customUnit, setCustomUnit] = useState<UnitId>("in");

  const isCustomPaper = settings.paperId === CUSTOM_PAPER_ID;

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-ink-800 dark:bg-ink-900">
      <div className="flex-1 overflow-y-auto">
        {/* Paper size */}
        <Section title="Paper size">
          <select
            value={settings.paperId}
            onChange={(e) => onPatch({ paperId: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
          >
            {PAPER_SIZES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} — {p.hint}
              </option>
            ))}
            <option value={CUSTOM_PAPER_ID}>Custom size…</option>
          </select>

          {isCustomPaper && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <LabeledNumber
                label="Width"
                value={fromMm(settings.customPaper?.widthMm ?? 210, customUnit)}
                onChange={(v) =>
                  onPatch({
                    customPaper: {
                      widthMm: toMm(v, customUnit),
                      heightMm: settings.customPaper?.heightMm ?? 297,
                    },
                  })
                }
              />
              <LabeledNumber
                label="Height"
                value={fromMm(settings.customPaper?.heightMm ?? 297, customUnit)}
                onChange={(v) =>
                  onPatch({
                    customPaper: {
                      widthMm: settings.customPaper?.widthMm ?? 210,
                      heightMm: toMm(v, customUnit),
                    },
                  })
                }
              />
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Unit</span>
                <select
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value as UnitId)}
                  className="rounded-md border border-slate-200 bg-white px-1.5 py-1.5 text-xs dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
                >
                  <option value="mm">mm</option>
                  <option value="cm">cm</option>
                  <option value="in">in</option>
                </select>
              </label>
            </div>
          )}
        </Section>

        {/* Orientation */}
        <Section title="Orientation">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onPatch({ orientation: "portrait" })}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium ${
                settings.orientation === "portrait"
                  ? "border-signal-500 bg-signal-100 text-signal-600"
                  : "border-slate-200 text-slate-500 dark:border-ink-700"
              }`}
            >
              <RectangleVertical size={14} /> Portrait
            </button>
            <button
              onClick={() => onPatch({ orientation: "landscape" })}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium ${
                settings.orientation === "landscape"
                  ? "border-signal-500 bg-signal-100 text-signal-600"
                  : "border-slate-200 text-slate-500 dark:border-ink-700"
              }`}
            >
              <RectangleHorizontal size={14} /> Landscape
            </button>
          </div>
        </Section>

        {/* Auto fit */}
        <Section title="Auto fit">
          <select
            value={settings.fitMode}
            onChange={(e) => onPatch({ fitMode: e.target.value as PrintSettings["fitMode"] })}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
          >
            <option value="auto">Auto Scale (recommended)</option>
            <option value="fit-page">Fit to Page</option>
            <option value="fill-page">Fill Page</option>
            <option value="actual-size">Actual Size (100%)</option>
            <option value="shrink-oversized">Shrink Oversized Pages</option>
          </select>
          <div className="flex flex-col gap-1.5 pt-1.5">
            <label className="flex items-center gap-2 text-xs text-ink-950 dark:text-paper-50">
              <input
                type="checkbox"
                checked={settings.centerHorizontal}
                onChange={(e) => onPatch({ centerHorizontal: e.target.checked })}
                className="accent-signal-600"
              />
              Center horizontally
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-950 dark:text-paper-50">
              <input
                type="checkbox"
                checked={settings.centerVertical}
                onChange={(e) => onPatch({ centerVertical: e.target.checked })}
                className="accent-signal-600"
              />
              Center vertically
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-950 dark:text-paper-50">
              <input
                type="checkbox"
                checked={settings.maintainAspectRatio}
                onChange={(e) => onPatch({ maintainAspectRatio: e.target.checked })}
                className="accent-signal-600"
              />
              Maintain aspect ratio
            </label>
          </div>
        </Section>

        {/* Margins */}
        <Section title="Margins">
          <select
            value={settings.marginPreset}
            onChange={(e) => onSetMarginPreset(e.target.value as PrintSettings["marginPreset"])}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
          >
            <option value="default">Default</option>
            <option value="none">No Margin</option>
            <option value="narrow">Narrow</option>
            <option value="normal">Normal</option>
            <option value="wide">Wide</option>
            <option value="custom">Custom</option>
          </select>
          {settings.marginPreset === "custom" && (
            <div className="grid grid-cols-2 gap-2 pt-1.5">
              {(["top", "bottom", "left", "right"] as const).map((side) => (
                <LabeledNumber
                  key={side}
                  label={side[0].toUpperCase() + side.slice(1)}
                  value={fromMm(settings.margins[side], settings.margins.unit)}
                  onChange={(v) =>
                    onPatch({
                      margins: {
                        ...settings.margins,
                        [side]: toMm(v, settings.margins.unit),
                      },
                    })
                  }
                />
              ))}
            </div>
          )}
        </Section>

        {/* Quality / Color / Duplex */}
        <Section title="Quality">
          <Segmented
            value={settings.quality}
            onChange={(v) => onPatch({ quality: v })}
            options={[
              { value: "draft", label: "Draft" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
              { value: "best", label: "Best" },
            ]}
          />
        </Section>

        <Section title="Color">
          <Segmented
            value={settings.color}
            onChange={(v) => onPatch({ color: v })}
            options={[
              { value: "color", label: "Color" },
              { value: "grayscale", label: "Grayscale" },
              { value: "blackwhite", label: "B & W" },
            ]}
          />
        </Section>

        <Section title="Duplex printing">
          <Segmented
            value={settings.duplex}
            onChange={(v) => onPatch({ duplex: v })}
            options={[
              { value: "single", label: "Single" },
              { value: "duplex-long", label: "Long edge" },
              { value: "duplex-short", label: "Short edge" },
            ]}
          />
          <p className="pt-1 text-[10.5px] leading-snug text-slate-400">
            Only applied if the selected printer supports duplex; otherwise the
            driver falls back to single-sided.
          </p>
        </Section>

        {/* Copies */}
        <Section title="Copies">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPatch({ copies: Math.max(1, settings.copies - 1) })}
              aria-label="Decrease copies"
              className="h-7 w-7 rounded-md border border-slate-200 text-sm text-slate-500 dark:border-ink-700"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              value={settings.copies}
              onChange={(e) => onPatch({ copies: Math.max(1, Number(e.target.value)) })}
              className="w-14 rounded-md border border-slate-200 bg-white px-2 py-1 text-center font-mono text-sm tabular text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
            />
            <button
              onClick={() => onPatch({ copies: settings.copies + 1 })}
              aria-label="Increase copies"
              className="h-7 w-7 rounded-md border border-slate-200 text-sm text-slate-500 dark:border-ink-700"
            >
              +
            </button>
          </div>
          <div className="flex flex-col gap-1.5 pt-2">
            <label className="flex items-center gap-2 text-xs text-ink-950 dark:text-paper-50">
              <input
                type="checkbox"
                checked={settings.collate}
                onChange={(e) => onPatch({ collate: e.target.checked })}
                className="accent-signal-600"
              />
              Collate
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-950 dark:text-paper-50">
              <input
                type="checkbox"
                checked={settings.reverseOrder}
                onChange={(e) => onPatch({ reverseOrder: e.target.checked })}
                className="accent-signal-600"
              />
              Reverse order
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-slate-400">Pages</span>
              <input
                type="text"
                placeholder="All"
                value={settings.pageRange}
                onChange={(e) => onPatch({ pageRange: e.target.value })}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-slate-400">Parity</span>
              <select
                value={settings.pageParity}
                onChange={(e) =>
                  onPatch({ pageParity: e.target.value as PrintSettings["pageParity"] })
                }
                className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
              >
                <option value="all">All pages</option>
                <option value="odd">Odd only</option>
                <option value="even">Even only</option>
              </select>
            </label>
          </div>
        </Section>

        {/* Page scaling */}
        <Section title="Page scaling">
          <select
            value={settings.scaling}
            onChange={(e) => onPatch({ scaling: e.target.value as PrintSettings["scaling"] })}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-ink-950 dark:border-ink-700 dark:bg-ink-900 dark:text-paper-50"
          >
            <option value="100">100%</option>
            <option value="fit-width">Fit Width</option>
            <option value="fit-height">Fit Height</option>
            <option value="fit-paper">Fit Paper</option>
            <option value="custom">Custom %</option>
          </select>
          {settings.scaling === "custom" && (
            <LabeledNumber
              label="Scale"
              value={settings.customScalePercent}
              min={1}
              step={1}
              suffix="%"
              onChange={(v) => onPatch({ customScalePercent: v })}
            />
          )}
        </Section>

        {/* Printer */}
        <Section title="">
          <PrinterSelect
            printerId={settings.printerId}
            onChange={(id) => onPatch({ printerId: id })}
          />
        </Section>
      </div>

      {/* Large, always-reachable print button */}
      <div className="border-t border-slate-200 p-4 dark:border-ink-800">
        <button
          onClick={onPrint}
          disabled={printDisabled}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-signal-600 py-3.5 text-sm font-semibold text-white shadow-panel transition-colors hover:bg-signal-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <PrinterIcon size={17} />
          Print{settings.copies > 1 ? ` · ${settings.copies} copies` : ""}
        </button>
      </div>
    </aside>
  );
}
