import { Printer, RefreshCw, CheckCircle2, ExternalLink } from "lucide-react";
import { useQzPrinters } from "../hooks/useQzPrinters";

export function PrinterSelect({
  printerId,
  onChange,
}: {
  printerId: string | null;
  onChange: (id: string | null) => void;
}) {
  const { status, printers, refresh } = useQzPrinters();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Printer
        </span>
        <button
          onClick={refresh}
          className="flex items-center gap-1 text-xs text-signal-600 hover:underline dark:text-signal-400"
        >
          <RefreshCw size={11} className={status === "connecting" ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {status === "connected" && printers.length > 0 ? (
        <div className="space-y-1.5">
          {printers.map((p) => (
            <label
              key={p.id}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-sm transition-colors ${
                printerId === p.id
                  ? "border-signal-500 bg-signal-100 dark:bg-signal-600/15"
                  : "border-slate-200 hover:bg-paper-100 dark:border-ink-700 dark:hover:bg-ink-800"
              }`}
            >
              <input
                type="radio"
                name="printer"
                checked={printerId === p.id}
                onChange={() => onChange(p.id)}
                className="accent-signal-600"
              />
              <Printer size={14} className="text-slate-400" />
              <span className="flex-1 truncate text-ink-950 dark:text-paper-50">{p.name}</span>
              {p.isDefault && (
                <span className="flex items-center gap-0.5 text-[10px] font-medium text-emerald-600">
                  <CheckCircle2 size={11} /> default
                </span>
              )}
            </label>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-200 bg-paper-50 p-3 text-xs text-slate-500 dark:border-ink-700 dark:bg-ink-950">
          {status === "connecting" ? (
            "Looking for QZ Tray on this computer…"
          ) : (
            <>
              <p className="mb-1.5">
                No local printer service detected. Browsers can't list installed
                printers on their own — that needs a small helper app running on
                this computer.
              </p>
              <a
                href="https://qz.io/download"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 font-medium text-signal-600 hover:underline dark:text-signal-400"
              >
                Install QZ Tray <ExternalLink size={11} />
              </a>
              <p className="mt-1.5">
                Without it, Print will open your browser's normal print dialog,
                where you can still choose any printer manually.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
