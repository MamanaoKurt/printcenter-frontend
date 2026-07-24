import { useCallback, useEffect, useState } from "react";
import type { DetectedPrinter } from "../types";
import { findPrinters } from "../lib/qzClient";

export type QzStatus = "idle" | "connecting" | "connected" | "unavailable" | "error";

export function useQzPrinters() {
  const [status, setStatus] = useState<QzStatus>("idle");
  const [printers, setPrinters] = useState<DetectedPrinter[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus("connecting");
    setErrorMessage(null);
    try {
      const found = await findPrinters();
      setPrinters(
        found.map((p) => ({
          id: p.name,
          name: p.name,
          isDefault: p.isDefault,
          status: "ready" as const,
          source: "qz" as const,
        }))
      );
      setStatus("connected");
    } catch (err) {
      // Most commonly: QZ Tray desktop app isn't installed/running on
      // this visitor's machine. That's expected for most public users
      // and isn't a bug -- the UI should offer the browser print dialog
      // instead rather than presenting this as an error state.
      setStatus("unavailable");
      setErrorMessage(err instanceof Error ? err.message : "QZ Tray unavailable.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, printers, errorMessage, refresh };
}
