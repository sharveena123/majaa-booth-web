/** Paths that are R2 objects, not TanStack gallery app routes. */
export function isGalleryR2ObjectPath(pathname: string): boolean {
  if (/^\/[^/]+\/hub\.json$/i.test(pathname)) return true;
  if (/^\/[^/]+\/download-manifest\.json$/i.test(pathname)) return true;
  if (/^\/[^/]+\/(index|operator)\.html$/i.test(pathname)) return true;
  // {prefix}/{sessionId}/{file}
  if (/^\/[^/]+\/[^/]+\/[^/]+\.(jpe?g|png|gif|mp4|json|webp)$/i.test(pathname)) return true;
  return false;
}

export const GALLERY_RESERVED_SESSION_SEGMENTS = new Set([
  "hub.json",
  "index.html",
  "operator.html",
  "hub",
  "index",
  "operator",
]);
