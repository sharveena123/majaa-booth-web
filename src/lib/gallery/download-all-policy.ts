import type { DownloadManifest } from "./download-manifest";

/** Below this, build the ZIP in the browser (no cloud copy). */
export const CLIENT_ZIP_MAX_BYTES = 200_000_000;

/** Above this, cloud Worker builds may time out — prefer booth `prepareEphemeralDownloadZip`. */
export const BOOTH_BUILD_RECOMMENDED_BYTES = 900_000_000;

/** Hard cap for Cloudflare Worker ephemeral ZIP builds (CPU / memory / wall time). */
export const CLOUD_BUILD_MAX_BYTES = 500_000_000;

export function manifestTotalBytes(manifest: DownloadManifest): number {
  if (manifest.totalBytes && manifest.totalBytes > 0) return manifest.totalBytes;
  let sum = 0;
  for (const f of manifest.files) {
    sum += f.sizeBytes && f.sizeBytes > 0 ? f.sizeBytes : 0;
  }
  if (sum > 0) return sum;
  return manifest.files.length * 2_500_000;
}

export function useCloudEphemeralZip(manifest: DownloadManifest): boolean {
  return manifestTotalBytes(manifest) > CLIENT_ZIP_MAX_BYTES;
}