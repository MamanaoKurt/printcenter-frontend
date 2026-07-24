import { useRef, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  X,
  RefreshCw,
  Upload,
  GripVertical,
  AlertCircle,
} from "lucide-react";
import clsx from "clsx";
import type { ManagedFile } from "../types";
import { formatBytes, badgeFor, ACCEPTED_EXTENSIONS } from "../lib/fileKind";

const KIND_ICON = { pdf: FileText, image: ImageIcon, office: FileText, text: FileText, unknown: FileIcon };

export function FileSidebar({
  files,
  activeId,
  onSelect,
  onAdd,
  onRemove,
  onReplace,
  onReorder,
}: {
  files: ManagedFile[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onReplace: (id: string, file: File) => void;
  onReorder: (from: number, to: number) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetId = useRef<string | null>(null);

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-ink-800 dark:bg-ink-900">
      <div className="p-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files.length) onAdd(e.dataTransfer.files);
          }}
          className={clsx(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors",
            dragOver
              ? "border-signal-500 bg-signal-100 dark:bg-signal-600/10"
              : "border-slate-200 bg-paper-50 dark:border-ink-800 dark:bg-ink-950"
          )}
        >
          <Upload size={20} className="text-signal-600 dark:text-signal-400" />
          <p className="text-sm font-medium text-ink-950 dark:text-paper-50">
            Drag files here
          </p>
          <p className="text-xs text-slate-400">or</p>
          <button
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-signal-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-signal-500"
          >
            Browse files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.map((e) => `.${e}`).join(",")}
            className="hidden"
            onChange={(e) => e.target.files && onAdd(e.target.files)}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.map((e) => `.${e}`).join(",")}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && replaceTargetId.current) onReplace(replaceTargetId.current, file);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3">
        {files.length === 0 ? (
          <p className="mt-6 px-2 text-center text-xs text-slate-400">
            No files yet. Uploaded files appear here, in print order.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {files.map((f, index) => {
              const Icon = KIND_ICON[f.kind];
              const isActive = f.id === activeId;
              return (
                <li
                  key={f.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== index) onReorder(dragIndex, index);
                    setDragIndex(null);
                  }}
                  onClick={() => onSelect(f.id)}
                  className={clsx(
                    "group flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors",
                    isActive
                      ? "border-signal-500 bg-signal-100 dark:bg-signal-600/15"
                      : "border-transparent hover:bg-paper-100 dark:hover:bg-ink-800"
                  )}
                >
                  <GripVertical size={13} className="shrink-0 cursor-grab text-slate-300" />
                  <Icon size={16} className="shrink-0 text-signal-600 dark:text-signal-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink-950 dark:text-paper-50">
                      {f.name}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span className="font-mono">{badgeFor(f.file)}</span>
                      <span>·</span>
                      <span className="tabular">{formatBytes(f.sizeBytes)}</span>
                      {f.converting && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1 text-signal-600 dark:text-signal-400">
                            <RefreshCw size={10} className="animate-spin" /> converting
                          </span>
                        </>
                      )}
                      {f.conversionError && (
                        <span className="flex items-center gap-1 text-registration-600">
                          <AlertCircle size={10} /> failed
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      replaceTargetId.current = f.id;
                      replaceInputRef.current?.click();
                    }}
                    title="Replace file"
                    aria-label="Replace file"
                    className="hidden h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-ink-950 group-hover:flex dark:hover:bg-ink-700"
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(f.id);
                    }}
                    title="Remove file"
                    aria-label="Remove file"
                    className="hidden h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-registration-100 hover:text-registration-600 group-hover:flex"
                  >
                    <X size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
