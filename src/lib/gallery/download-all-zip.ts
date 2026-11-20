import { downloadZip, predictLength } from "client-zip";
import { normalizeDownloadManifest } from "./download-manifest";
import { type GalleryWorkerEnv, resolveGalleryAssetOrigin } from "./resolve-asset-origin";

function safeZipStem(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 80) || "event";
}

function galleryObjectUrl(upstreamBase: string, prefix: string, sessionId: string, name: string): string {
  const path = [prefix, sessionId, name].map((p) => encodeURIComponent(p)).join("/");
  return `${upstreamBase}/${path}`;
}

export async function canBuildDownloadAllZip(eventPrefix: string, bindings: GalleryWorkerEnv): Promise<boolean> {
  const upstreamBase = await resolveGalleryAssetOrigin(eventPrefix, bindings);
  if (!upstreamBase) return false;
  try {
    const res = await fetch(`${upstreamBase}/${encodeURIComponent(eventPrefix)}/download-manifest.json`, {
      method: "HEAD",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Stream one ZIP for the full event (no parts, no extra R2 copy). */
export async function buildDownloadAllZipResponse(eventPrefix: string, bindings: GalleryWorkerEnv): Promise<Response> {
  const upstreamBase = await resolveGalleryAssetOrigin(eventPrefix, bindings);
  if (!upstreamBase) {
    return new Response("Gallery storage is not configured for this event.", { status: 404 });
  }

  const manifestRes = await fetch(`${upstreamBase}/${encodeURIComponent(eventPrefix)}/download-manifest.json`, {
    cf: { cacheTtl: 120 },
  });
  if (!manifestRes.ok) {
    return new Response("Download manifest not found.", { status: 404 });
  }

  const manifest = normalizeDownloadManifest((await manifestRes.json()) as object);
  if (manifest.files.length === 0) {
    return new Response("No files to download.", { status: 404 });
  }

  const metaForLength = manifest.files.map((f) => ({
    name: `${f.bucket}/${f.sessionId}__${f.name}`,
    size: BigInt(f.sizeBytes && f.sizeBytes > 0 ? f.sizeBytes : 2_500_000),
  }));

  async function* zipEntries() {
    for (const f of manifest.files) {
      const res = await fetch(galleryObjectUrl(upstreamBase, eventPrefix, f.sessionId, f.name));
      if (!res.ok) continue;
      yield {
        name: `${f.bucket}/${f.sessionId}__${f.name}`,
        input: res,
      };
    }
  }

  const filename = `${safeZipStem(manifest.eventName)}-all.zip`;
  const length = Number(predictLength(metaForLength));
  const zip = downloadZip(zipEntries(), { length });

  const headers = new Headers(zip.headers);
  headers.set("Content-Disposition", `attachment; filename="${filename}"`);
  headers.set("Content-Length", String(length));
  headers.set("Cache-Control", "no-store");
  headers.set("Access-Control-Allow-Origin", "*");

  return new Response(zip.body, { status: zip.status, headers });
}