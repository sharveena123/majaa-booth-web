export type GalleryWorkerEnv = {
  GALLERY_ASSET_ORIGIN?: string;
  GALLERY_CONTROL_API_URL?: string;
};

const assetOriginCache = new Map<string, { origin: string; exp: number }>();
const ASSET_ORIGIN_CACHE_MS = 60_000;

export async function resolveGalleryAssetOrigin(
  prefix: string,
  bindings: GalleryWorkerEnv,
): Promise<string | null> {
  const now = Date.now();
  const cached = assetOriginCache.get(prefix);
  if (cached && cached.exp > now) return cached.origin;

  const apiBase = bindings.GALLERY_CONTROL_API_URL?.trim().replace(/\/$/, "");
  if (apiBase) {
    try {
      const lookup = `${apiBase}/v1/public/gallery/asset-origin?prefix=${encodeURIComponent(prefix)}`;
      const res = await fetch(lookup, { method: "GET", cf: { cacheTtl: 60 } });
      if (res.ok) {
        const payload = (await res.json()) as { assetOrigin?: string };
        const origin = payload.assetOrigin?.trim().replace(/\/$/, "");
        if (origin) {
          assetOriginCache.set(prefix, { origin, exp: now + ASSET_ORIGIN_CACHE_MS });
          return origin;
        }
      }
    } catch (error) {
      console.warn("gallery asset-origin lookup failed", prefix, error);
    }
  }

  const fallback = bindings.GALLERY_ASSET_ORIGIN?.trim().replace(/\/$/, "");
  return fallback || null;
}

export function workerGalleryEnv(): GalleryWorkerEnv | undefined {
  return (globalThis as { __env__?: GalleryWorkerEnv }).__env__;
}
