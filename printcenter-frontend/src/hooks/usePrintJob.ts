import { useCallback, useState } from "react";
import type { ManagedFile, PrintSettings } from "../types";
import { buildPageList, applyCopies, composePrintPdf, printPdfBlobViaBrowser } from "../lib/printPipeline";
import { printViaQz } from "../lib/qzClient";
import { getPaperSize, orientedSize, CUSTOM_PAPER_ID } from "../lib/paperSizes";
import { fromMm } from "../lib/units";

export type PrintJobStatus =
  | { phase: "idle" }
  | { phase: "composing"; done: number; total: number }
  | { phase: "sending" }
  | { phase: "done" }
  | { phase: "error"; message: string };

export function usePrintJob() {
  const [status, setStatus] = useState<PrintJobStatus>({ phase: "idle" });

  const run = useCallback(async (files: ManagedFile[], settings: PrintSettings) => {
    if (files.length === 0) return;
    try {
      const basePages = await buildPageList(files, settings);
      if (basePages.length === 0) {
        setStatus({ phase: "error", message: "The page range/parity filter matched no pages." });
        return;
      }

      const useQz = !!settings.printerId;

      // QZ path replicates copies/collate itself (see printPipeline.ts
      // doc comment) and asks QZ for exactly 1 copy so nothing doubles
      // up; the browser fallback leaves copies to the OS dialog.
      const pages = useQz ? applyCopies(basePages, settings.copies, settings.collate) : basePages;

      const pdfBlob = await composePrintPdf(pages, settings, (done, total) =>
        setStatus({ phase: "composing", done, total })
      );

      setStatus({ phase: "sending" });

      if (useQz && settings.printerId) {
        const preset = getPaperSize(settings.paperId);
        const base =
          settings.paperId === CUSTOM_PAPER_ID && settings.customPaper
            ? settings.customPaper
            : preset ?? { widthMm: 210, heightMm: 297 };
        const paper = orientedSize(base.widthMm, base.heightMm, settings.orientation);
        const base64 = await blobToBase64(pdfBlob);
        await printViaQz({
          printerName: settings.printerId,
          pdfDataUri: base64,
          copies: 1, // already replicated into the page sequence above
          quality: settings.quality,
          color: settings.color,
          duplex: settings.duplex,
          orientation: settings.orientation,
          paperWidthIn: fromMm(paper.widthMm, "in"),
          paperHeightIn: fromMm(paper.heightMm, "in"),
        });
      } else {
        await printPdfBlobViaBrowser(pdfBlob);
      }

      setStatus({ phase: "done" });
      setTimeout(() => setStatus({ phase: "idle" }), 2500);
    } catch (err) {
      setStatus({
        phase: "error",
        message: err instanceof Error ? err.message : "Printing failed unexpectedly.",
      });
    }
  }, []);

  return { status, run };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Strip the "data:application/pdf;base64," prefix -- QZ Tray
      // wants the raw base64 payload, not a full data: URI.
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
