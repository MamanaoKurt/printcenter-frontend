import type { ColorMode, DuplexMode, PrintQuality } from "../types";
import { qualityToDpi } from "./quality";

// Loaded on demand: most visitors won't have QZ Tray installed, so there's
// no reason to ship it in the main bundle or probe localhost:8181 before
// the person has even opened the printer panel.
let qzPromise: Promise<typeof import("qz-tray").default> | null = null;
function getQz() {
  if (!qzPromise) qzPromise = import("qz-tray").then((m) => m.default);
  return qzPromise;
}

// ---------------------------------------------------------------------
// QZ Tray integration.
//
// IMPORTANT ARCHITECTURAL FACT, not a limitation of this code: a website
// cannot enumerate a visitor's installed printers through browser APIs
// alone -- that capability was deliberately removed from the web
// platform as a fingerprinting/privacy risk. QZ Tray works around this
// by running a small local service on the visitor's own machine that
// this page talks to over a local WebSocket (wss://localhost:8181...).
// If that service isn't installed and running, printer detection is
// impossible from a website, full stop -- for ANY website, not just
// this one. So:
//   - When QZ Tray is running locally, we get real printer discovery,
//     status, and silent/direct printing with copies/duplex/color set
//     programmatically.
//   - When it isn't, we fall back to the browser's native print dialog
//     (see printBridge.ts), where the OS lets the person pick a printer
//     and set most of these same options manually.
//
// Unsigned QZ Tray connections show the visitor a one-time permission
// popup per session. For a fully silent production experience, generate
// a signing certificate at https://qz.io and wire up qz.security.*
// (see README "QZ Tray setup" section) -- the private key must live on
// your backend, never in this frontend bundle.
// ---------------------------------------------------------------------

let connecting: Promise<void> | null = null;

export async function connectQz(): Promise<void> {
  const qz = await getQz();
  if (qz.websocket.isActive()) return;
  if (connecting) return connecting;
  connecting = qz.websocket.connect({ retries: 2, delay: 1 }).finally(() => {
    connecting = null;
  });
  return connecting;
}

export async function disconnectQz(): Promise<void> {
  const qz = await getQz();
  if (qz.websocket.isActive()) {
    await qz.websocket.disconnect();
  }
}

export interface QzPrinterInfo {
  name: string;
  isDefault: boolean;
}

export async function findPrinters(): Promise<QzPrinterInfo[]> {
  const qz = await getQz();
  await connectQz();
  const [names, defaultName] = await Promise.all([
    qz.printers.find() as Promise<string[]>,
    qz.printers.getDefault().catch(() => null) as Promise<string | null>,
  ]);
  return names.map((name) => ({ name, isDefault: name === defaultName }));
}

/** QZ Tray doesn't have a single "quality" knob -- draft/normal/high/best
 *  map to output resolution via the same table used to rasterize the
 *  composed print PDF (see lib/quality.ts), so both paths agree. */
function qualityToDensity(quality: PrintQuality): number {
  return qualityToDpi(quality);
}

function colorModeToQz(mode: ColorMode): "color" | "grayscale" {
  // QZ Tray's colorType only distinguishes color vs grayscale; true
  // 1-bit black & white is a driver-level dithering choice we request
  // via grayscale + high density, which is the closest portable
  // equivalent across printer drivers.
  return mode === "color" ? "color" : "grayscale";
}

function duplexToQz(mode: DuplexMode): "duplex" | "duplexShort" | undefined {
  if (mode === "duplex-long") return "duplex";
  if (mode === "duplex-short") return "duplexShort";
  return undefined;
}

export interface QzPrintJob {
  printerName: string;
  pdfDataUri: string; // raw base64 PDF payload (no "data:" prefix) -- see blobToBase64
  copies: number;
  quality: PrintQuality;
  color: ColorMode;
  duplex: DuplexMode;
  orientation: "portrait" | "landscape";
  paperWidthIn: number;
  paperHeightIn: number;
}

export async function printViaQz(job: QzPrintJob): Promise<void> {
  const qz = await getQz();
  await connectQz();
  const config = qz.configs.create(job.printerName, {
    copies: job.copies,
    colorType: colorModeToQz(job.color),
    duplex: duplexToQz(job.duplex),
    orientation: job.orientation,
    density: qualityToDensity(job.quality),
    size: { width: job.paperWidthIn, height: job.paperHeightIn },
    units: "in",
    // We already computed exact scale/centering ourselves (see
    // autoFit.ts) and baked it into the PDF, so QZ should print the
    // page as-is rather than re-scaling it a second time.
    scaleContent: false,
  });
  await qz.print(config, [
    { type: "pixel", format: "pdf", flavor: "base64", data: job.pdfDataUri },
  ]);
}
