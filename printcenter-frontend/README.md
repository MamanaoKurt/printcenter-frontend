# PrintCenter — Frontend

React + TypeScript + Vite + Tailwind frontend for PrintCenter. Talks to the [backend](https://github.com/MamanaoKurt/printcenter-backend) for Office-document conversion; everything else (PDF/image preview, auto-fit, printing) runs entirely in the browser.

**Verified in development**: type-checks clean (`tsc --noEmit`), builds clean (`vite build`), and was run together with the real backend through the Vite dev proxy for an actual end-to-end file conversion. **Not verified**: a real deployed build against a real deployed backend, or on a real printer via QZ Tray — test both once deployed.

## Local development

```bash
npm install
npm run dev        # http://localhost:5173
```

By default this proxies `/api/*` to `http://localhost:4000` (see `vite.config.ts`) — run the [backend](https://github.com/MamanaoKurt/printcenter-backend) locally alongside it, or point `VITE_API_BASE_URL` (below) at a deployed backend instead.

## Environment variables

Create `.env` (not committed) with:

```
VITE_API_BASE_URL=https://your-backend-url.example.com
```

Leave it unset for local dev — the Vite proxy handles it. **Set it before deploying**, pointing at wherever the backend ends up (Railway/Render/DigitalOcean/Vercel — see the backend repo's README).

## Building

```bash
npm run build       # outputs dist/, ~180KB gzipped main bundle
```
pdf.js, pdf-lib, and the QZ Tray client are all lazy-loaded on first use rather than bundled upfront.

## Deployment

**Vercel** (recommended, zero config):
1. Import this repo as a new Vercel project — it auto-detects Vite.
2. Set `VITE_API_BASE_URL` in the project's Environment Variables to your deployed backend's URL.
3. Deploy. Vercel provisions HTTPS automatically on both the default and any custom domain.

**Netlify** works the same way — `npm run build`, publish directory `dist`, same `VITE_API_BASE_URL` env var in site settings.

After the backend's URL is live, come back and set `VITE_API_BASE_URL` here, and set `CORS_ORIGIN` on the backend to this frontend's URL — then redeploy both.

## Printer integration

- **QZ Tray** (preferred): the end user installs it locally; this app detects and uses it automatically when running. See the backend repo's README for the full explanation of why this can't work any other way in a browser.
- **No QZ Tray**: falls back to the browser's native print dialog with a pre-composed, correctly-sized PDF — works with zero setup, on any computer.
