import type { ReactNode } from "react";
import clsx from "clsx";

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2 border-b border-slate-100 px-4 py-3.5 dark:border-ink-800">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </span>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-lg bg-paper-100 p-1 dark:bg-ink-950">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={clsx(
            "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
            value === opt.value
              ? "bg-white text-ink-950 shadow-sm dark:bg-ink-800 dark:text-paper-50"
              : "text-slate-500 hover:text-ink-950 dark:hover:text-paper-50"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function LabeledNumber({
  label,
  value,
  onChange,
  min = 0,
  step = 0.1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <div className="flex items-center rounded-md border border-slate-200 bg-white px-2 py-1 dark:border-ink-700 dark:bg-ink-900">
        <input
          type="number"
          value={value}
          min={min}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-transparent font-mono text-xs tabular text-ink-950 outline-none dark:text-paper-50"
        />
        {suffix && <span className="text-[10px] text-slate-400">{suffix}</span>}
      </div>
    </label>
  );
}
