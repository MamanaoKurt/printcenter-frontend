import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, AlertCircle, X } from "lucide-react";
import { TopBar } from "./components/TopBar";
import { FileSidebar } from "./components/FileSidebar";
import { PreviewPanel } from "./components/PreviewPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { useManagedFiles } from "./hooks/useManagedFiles";
import { usePrintSettings } from "./hooks/usePrintSettings";
import { usePrintJob } from "./hooks/usePrintJob";

const THEME_KEY = "printcenter:theme";

export default function App() {
  const {
    files,
    activeId,
    setActiveId,
    addFiles,
    removeFile,
    replaceFile,
    reorder,
    rejected,
    clearRejected,
    activeFile,
  } = useManagedFiles();

  const [settings, dispatch] = usePrintSettings();
  const { status: jobStatus, run: runPrintJob } = usePrintJob();

  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    window.localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  const patch = (value: Partial<typeof settings>) => dispatch({ type: "patch", value });

  const handlePrint = () => {
    void runPrintJob(files, settings);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar
        activeFileName={activeFile?.name ?? null}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      <div className="flex min-h-0 flex-1">
        <FileSidebar
          files={files}
          activeId={activeId}
          onSelect={setActiveId}
          onAdd={addFiles}
          onRemove={removeFile}
          onReplace={replaceFile}
          onReorder={reorder}
        />

        <PreviewPanel
          file={activeFile}
          settings={settings}
          onZoomChange={(zoomPercent) => patch({ zoomPercent })}
        />

        <SettingsPanel
          settings={settings}
          onPatch={patch}
          onSetMarginPreset={(preset) => dispatch({ type: "set-margin-preset", preset })}
          onPrint={handlePrint}
          printDisabled={files.length === 0 || jobStatus.phase === "composing" || jobStatus.phase === "sending"}
        />
      </div>

      {/* Rejected-file notice */}
      <AnimatePresence>
        {rejected.length > 0 && (
          <Toast key="rejected" tone="error" onClose={clearRejected}>
            {rejected.length === 1
              ? `"${rejected[0]}" isn't a supported file type.`
              : `${rejected.length} files aren't a supported type and were skipped.`}
          </Toast>
        )}
      </AnimatePresence>

      {/* Print job status */}
      <AnimatePresence>
        {jobStatus.phase === "composing" && (
          <Toast key="composing" tone="progress">
            Preparing page {jobStatus.done} of {jobStatus.total}…
          </Toast>
        )}
        {jobStatus.phase === "sending" && (
          <Toast key="sending" tone="progress">
            Sending to printer…
          </Toast>
        )}
        {jobStatus.phase === "done" && (
          <Toast key="done" tone="success">
            Sent to printer.
          </Toast>
        )}
        {jobStatus.phase === "error" && (
          <Toast key="error" tone="error">
            Couldn't print: {jobStatus.message}
          </Toast>
        )}
      </AnimatePresence>
    </div>
  );
}

function Toast({
  tone,
  children,
  onClose,
}: {
  tone: "progress" | "success" | "error";
  children: React.ReactNode;
  onClose?: () => void;
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Loader2;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, x: "-50%" }}
      animate={{ opacity: 1, y: 0, x: "-50%" }}
      exit={{ opacity: 0, y: 8, x: "-50%" }}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className={`fixed bottom-5 left-1/2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm shadow-floating ${
        tone === "success"
          ? "bg-emerald-600 text-white"
          : tone === "error"
            ? "bg-registration-600 text-white"
            : "bg-ink-950 text-white"
      }`}
    >
      <Icon size={15} className={tone === "progress" ? "animate-spin" : ""} />
      {children}
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss" className="ml-1 opacity-70 hover:opacity-100">
          <X size={13} />
        </button>
      )}
    </motion.div>
  );
}
