// Talks to the Express backend for the two things that genuinely need a
// server: validating/storing uploads, and converting Office documents
// (DOCX/PPT/XLS/...) to PDF via LibreOffice so they can go through the
// same PDF.js preview pipeline as native PDFs.
//
// In dev, Vite proxies /api to http://localhost:4000 (see vite.config.ts).
// In production, set VITE_API_BASE_URL to your deployed backend's URL.

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function handle(res: Response) {
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* non-JSON error body, keep statusText */
    }
    throw new ApiError(message, res.status);
  }
  return res;
}

/** Upload a file and, if it's an Office document, get back a converted
 *  PDF blob for preview. Native PDFs/images never hit the network --
 *  the caller should preview those directly from the local File object. */
export async function convertToPdf(file: File): Promise<Blob> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/convert`, {
    method: "POST",
    body: form,
  }).then(handle);
  return res.blob();
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}
