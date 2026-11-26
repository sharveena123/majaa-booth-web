import { galleryAssetOrigin } from "./asset-origin";

export { galleryAssetOrigin };

/** App routes that must not be treated as event gallery prefixes (/{prefix}/…). */
export const GALLERY_RESERVED_PREFIXES = new Set([
  "admin",
  "dashboard",
  "login",
  "signup",
  "privacy",
  "terms",
  "api",
  "assets",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "_build",
]);

export function isGalleryReservedPrefix(segment: string): boolean {
  const lower = segment.toLowerCase();
  return GALLERY_RESERVED_PREFIXES.has(lower) || lower.startsWith("_");
}

export function galleryAssetUrl(prefix: string, ...parts: string[]): string {
  const base = galleryAssetOrigin();
  const path = [prefix, ...parts].map((p) => encodeURIComponent(p)).join("/");
  return `${base}/${path}`;
}

/** Guest share page for one session (used in session QR codes). */
export function gallerySessionPageUrl(eventPrefix: string, sessionId: string): string {
  const base =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : galleryAssetOrigin();
  const path = [eventPrefix, sessionId].map((p) => encodeURIComponent(p)).join("/");
  return `${base}/${path}/`;
}
