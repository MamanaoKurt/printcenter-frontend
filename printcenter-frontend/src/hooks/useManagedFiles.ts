import { useCallback, useState } from "react";
import type { ManagedFile } from "../types";
import { classifyFile, isAcceptedFile } from "../lib/fileKind";
import { convertToPdf } from "../lib/api";
import { loadPdf } from "../lib/pdfEngine";

let idCounter = 0;
const nextId = () => `f${++idCounter}-${Date.now().toString(36)}`;

export function useManagedFiles() {
  const [files, setFiles] = useState<ManagedFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rejected, setRejected] = useState<string[]>([]);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const accepted = list.filter(isAcceptedFile);
    const badNames = list.filter((f) => !isAcceptedFile(f)).map((f) => f.name);
    if (badNames.length) setRejected(badNames);

    const managed: ManagedFile[] = accepted.map((file) => {
      const kind = classifyFile(file);
      return {
        id: nextId(),
        file,
        name: file.name,
        sizeBytes: file.size,
        kind,
        previewUrl: kind === "pdf" || kind === "image" ? URL.createObjectURL(file) : null,
        converting: kind === "office",
        conversionError: null,
        pageCount: 1,
      };
    });

    setFiles((prev) => [...prev, ...managed]);
    setActiveId((prev) => prev ?? managed[0]?.id ?? null);

    // Kick off server-side conversion for any Office documents so their
    // preview becomes available without blocking the upload itself.
    for (const m of managed) {
      if (m.kind === "office") void convertOne(m.id, m.file);
    }
  }, []);

  const convertOne = useCallback(async (id: string, file: File) => {
    try {
      const pdfBlob = await convertToPdf(file);
      const url = URL.createObjectURL(pdfBlob);
      const doc = await loadPdf(await pdfBlob.arrayBuffer());
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id
            ? { ...f, previewUrl: url, converting: false, pageCount: doc.numPages }
            : f
        )
      );
    } catch (err) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
                ...f,
                converting: false,
                conversionError:
                  err instanceof Error ? err.message : "Conversion failed.",
              }
            : f
        )
      );
    }
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
    setActiveId((prev) => (prev === id ? null : prev));
  }, []);

  const replaceFile = useCallback(
    (id: string, file: File) => {
      removeFile(id);
      addFiles([file]);
    },
    [removeFile, addFiles]
  );

  const reorder = useCallback((fromIndex: number, toIndex: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const setPageCount = useCallback((id: string, count: number) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, pageCount: count } : f)));
  }, []);

  return {
    files,
    activeId,
    setActiveId,
    addFiles,
    removeFile,
    replaceFile,
    reorder,
    setPageCount,
    rejected,
    clearRejected: () => setRejected([]),
    activeFile: files.find((f) => f.id === activeId) ?? null,
  };
}
