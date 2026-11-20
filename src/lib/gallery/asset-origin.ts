/**
 * Where hub.json and session media are fetched from.
 * - Browser / SSR build: `VITE_GALLERY_ASSET_ORIGIN` = platform host (https://majaabooth.my); the worker proxies to each org bucket.
 * - Worker: resolves upstream via `GALLERY_CONTROL_API_URL` + event prefix (booth registers on hub upload). Optional `GALLERY_ASSET_ORIGIN` is dev-only fallback.
 */
type WorkerEnv = { GALLERY_ASSET_ORIGIN?: string };

/** Upstream gallery bucket public base when running on the Cloudflare Worker (SSR). */
function workerGalleryUpstream(): string | undefined {
  const env = (globalThis as { __env__?: WorkerEnv }).__env__;
  const base = env?.GALLERY_ASSET_ORIGIN?.trim();
  return base ? base.replace(/\/$/, "") : undefined;
}

export function galleryAssetOrigin(): string {
  const fromWorker = workerGalleryUpstream();
  if (fromWorker) return fromWorker;
  const fromEnv = import.meta.env.VITE_GALLERY_ASSET_ORIGIN?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}
