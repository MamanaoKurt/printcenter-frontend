import { Moon, Sun } from "lucide-react";
import { BrandMark } from "./RegistrationMark";

export function TopBar({
  activeFileName,
  isDark,
  onToggleTheme,
}: {
  activeFileName: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 dark:border-ink-800 dark:bg-ink-900">
      <div className="flex items-center gap-2.5">
        <BrandMark size={24} />
        <span className="font-display text-[15px] font-semibold tracking-tight text-ink-950 dark:text-paper-50">
          PrintCenter
        </span>
        {activeFileName && (
          <>
            <span className="mx-1 text-slate-300 dark:text-ink-800">/</span>
            <span className="max-w-[38ch] truncate text-sm text-slate-500 dark:text-slate-400">
              {activeFileName}
            </span>
          </>
        )}
      </div>

      <button
        onClick={onToggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink-950 dark:text-slate-400 dark:hover:bg-ink-800 dark:hover:text-paper-50"
      >
        {isDark ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </header>
  );
}
