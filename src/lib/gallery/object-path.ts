/** Paths that are gallery bucket objects, not TanStack gallery app routes. */
export function isGalleryObjectPath(pathname: string): boolean {
  if (/^\/[^/]+\/hub\.json$/i.test(pathname)) return true;
  if (/^\/[^/]+\/download-manifest\.json$/i.test(pathname)) return true;
  if (/^\/[^/]+\/event-all(?:-\d+)?\.zip$/i.test(pathname)) return true;
  if (/^\/[^/]+\/_ephemeral\//i.test(pathname)) return true;
  if (/^\/[^/]+\/(index|operator|album)\.html$/i.test(pathname)) return true;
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
