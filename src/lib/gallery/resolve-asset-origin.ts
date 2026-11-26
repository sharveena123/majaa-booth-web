export type GalleryWorkerEnv = {
  GALLERY_ASSET_ORIGIN?: string;
  GALLERY_CONTROL_API_URL?: string;
};

/** Same default as `wrangler.toml` — used when Vite dev does not inject Worker `vars`. */
export const DEFAULT_GALLERY_CONTROL_API_URL = "https://majaa-control-api.majaaphotobooth.workers.dev";

export function mergeGalleryWorkerEnv(env?: GalleryWorkerEnv): GalleryWorkerEnv {
  const vite =
    typeof import.meta !== "undefined" && import.meta.env
      ? String(import.meta.env.VITE_GALLERY_CONTROL_API_URL ?? "").trim()
      : "";
  const control =
    env?.GALLERY_CONTROL_API_URL?.trim() || vite || DEFAULT_GALLERY_CONTROL_API_URL;
  const asset = env?.GALLERY_ASSET_ORIGIN?.trim();
  return {
    GALLERY_CONTROL_API_URL: control,
    ...(asset ? { GALLERY_ASSET_ORIGIN: asset } : {}),
  };
}

export type GalleryDelivery =
  | { mode: "platform" }
  | { mode: "r2"; origin: string };

const deliveryCache = new Map<string, { delivery: GalleryDelivery; exp: number }>();
const DELIVERY_CACHE_MS = 60_000;

async function lookupGalleryDelivery(prefix: string, bindings: GalleryWorkerEnv): Promise<GalleryDelivery | null> {
  const env = mergeGalleryWorkerEnv(bindings);
  const apiBase = env.GALLERY_CONTROL_API_URL?.trim().replace(/\/$/, "");
  if (apiBase) {
    try {
      const lookup = `${apiBase}/v1/public/gallery/asset-origin?prefix=${encodeURIComponent(prefix)}`;
      const res = await fetch(lookup, { method: "GET", cf: { cacheTtl: 60 } });
      if (res.ok) {
        const payload = (await res.json()) as { mode?: string; assetOrigin?: string };
        if (payload.mode === "platform") {
          return { mode: "platform" };
        }
        const origin = payload.assetOrigin?.trim().replace(/\/$/, "");
        if (origin) {
          return { mode: "r2", origin };
        }
      }
    } catch (error) {
      console.warn("gallery asset-origin lookup failed", prefix, error);
    }
  }

  const fallback = env.GALLERY_ASSET_ORIGIN?.trim().replace(/\/$/, "");
  return fallback ? { mode: "r2", origin: fallback } : null;
}

export async function resolveGalleryDelivery(
  prefix: string,
  bindings: GalleryWorkerEnv,
): Promise<GalleryDelivery | null> {
  const now = Date.now();
  const cached = deliveryCache.get(prefix);
  if (cached && cached.exp > now) return cached.delivery;

  const delivery = await lookupGalleryDelivery(prefix, bindings);
  if (delivery) {
    deliveryCache.set(prefix, { delivery, exp: now + DELIVERY_CACHE_MS });
  }
  return delivery;
}

/** When delivery is `platform`, fetches via control API (no pub-*.r2.dev). */
export async function fetchPlatformGalleryObject(
  prefix: string,
  objectPath: string,
  bindings: GalleryWorkerEnv,
  init?: RequestInit,
): Promise<Response> {
  const env = mergeGalleryWorkerEnv(bindings);
  const apiBase = env.GALLERY_CONTROL_API_URL?.trim().replace(/\/$/, "");
  if (!apiBase) {
    return new Response("Gallery control API is not configured", { status: 503 });
  }
  const url = `${apiBase}/v1/public/gallery/object?prefix=${encodeURIComponent(prefix)}&path=${encodeURIComponent(objectPath)}`;
  return fetch(url, { method: init?.method ?? "GET", ...init });
}

export async function resolveGalleryAssetOrigin(
  prefix: string,
  bindings: GalleryWorkerEnv,
): Promise<string | null> {
  const delivery = await resolveGalleryDelivery(prefix, bindings);
  if (!delivery || delivery.mode === "platform") return null;
  return delivery.origin;
}

export function workerGalleryEnv(): GalleryWorkerEnv | undefined {
  return (globalThis as { __env__?: GalleryWorkerEnv }).__env__;
}