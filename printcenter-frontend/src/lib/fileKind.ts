import type { SourceKind } from "../types";

const OFFICE_EXTENSIONS = ["doc", "docx", "ppt", "pptx", "xls", "xlsx"];
const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "bmp", "gif", "webp", "svg"];

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function classifyFile(file: File): SourceKind {
  const ext = extensionOf(file.name);
  if (ext === "pdf" || file.type === "application/pdf") return "pdf";
  if (IMAGE_EXTENSIONS.includes(ext) || file.type.startsWith("image/")) return "image";
  if (OFFICE_EXTENSIONS.includes(ext)) return "office";
  if (ext === "txt" || file.type === "text/plain") return "text";
  return "unknown";
}

export const ACCEPTED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "jpg",
  "jpeg",
  "png",
  "bmp",
  "gif",
  "webp",
  "svg",
  "txt",
];

export function isAcceptedFile(file: File): boolean {
  return ACCEPTED_EXTENSIONS.includes(extensionOf(file.name));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(1)} ${units[i]}`;
}

/** Short uppercase badge shown in the file list, e.g. "PDF", "DOCX". */
export function badgeFor(file: File): string {
  const ext = extensionOf(file.name);
  return ext ? ext.toUpperCase() : "FILE";
}
