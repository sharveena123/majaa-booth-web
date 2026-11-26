import { galleryAssetUrl } from "./constants";
import type { DownloadManifest } from "./download-manifest";
import { normalizeDownloadManifest } from "./download-manifest";
import {
  type GalleryWorkerEnv,
  fetchPlatformGalleryObject,
  mergeGalleryWorkerEnv,
  resolveGalleryDelivery,
} from "./resolve-asset-origin";

export type ArchiveBuildProgress = {
  phase: "packing" | "assembling" | "uploading" | "finalizing";
  filesDone?: number;
  filesTotal?: number;
  bytesUploaded?: number;
  zipBytesEstimate?: number;
};

export type EphemeralArchiveStatus = {
  status: "missing" | "building" | "ready" | "failed" | "stale";
  archiveVersion?: string;
  zipBytes?: number;
  downloadPath?: string;
  deleteAt?: string;
  error?: string;
  progress?: ArchiveBuildProgress;
};

function parseProgress(raw: Record<string, unknown>): ArchiveBuildProgress | undefined {
  const p = raw.progress;
  if (!p || typeof p !== "object") return undefined;
  const o = p as Record<string, unknown>;
  const phase = String(o.phase ?? "packing").toLowerCase();
  if (phase !== "packing" && phase !== "assembling" && phase !== "uploading" && phase !== "finalizing") {
    return undefined;
  }
  const num = (k: string, alt: string) => {
    const v = o[k] ?? o[alt];
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
  };
  return {
    phase: phase as ArchiveBuildProgress["phase"],
    filesDone: num("filesDone", "files_done"),
    filesTotal: num("filesTotal", "files_total"),
    bytesUploaded: num("bytesUploaded", "bytes_uploaded"),
    zipBytesEstimate: num("zipBytesEstimate", "zip_bytes_estimate"),
  };
}

function formatGiB(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(0)} MB`;
  return `${(bytes / 1e3).toFixed(0)} KB`;
}

export function describeArchiveBuildProgress(progress?: ArchiveBuildProgress): string | null {
  if (!progress) return null;
  if (progress.phase === "packing") {
    if (progress.filesTotal && progress.filesDone != null) {
      const pct = Math.min(100, Math.round((progress.filesDone / progress.filesTotal) * 100));
      return `Packing ${progress.filesDone} / ${progress.filesTotal} files (${pct}%)`;
    }
    return "Packing gallery files…";
  }
  if (progress.phase === "assembling") {
    const est = progress.zipBytesEstimate;
    const up = progress.bytesUploaded ?? 0;
    if (est && est > 0) {
      const pct = Math.min(99, Math.round((up / est) * 100));
      return `Building archive ${formatGiB(up)} / ${formatGiB(est)} (${pct}%) — large events can take 10–30 min`;
    }
    return "Building archive from gallery files…";
  }
  if (progress.phase === "uploading") {
    const est = progress.zipBytesEstimate;
    const up = progress.bytesUploaded ?? 0;
    if (up === 0 && est && est > 800_000_000) {
      return `Uploading archive to storage (~${formatGiB(est)})… first progress can take several minutes; keep the booth app open`;
    }
    if (up === 0) {
      return "Uploading archive to storage…";
    }
    if (est && est > 0) {
      const pct = Math.min(99, Math.round((up / est) * 100));
      return `Uploading archive ${formatGiB(up)} / ${formatGiB(est)} (${pct}%)`;
    }
    return `Uploading archive… ${formatGiB(up)}`;
  }
  return "Finalizing…";
}

function ephemeralStatusUrl(upstreamBase: string, eventPrefix: string): string {
  return `${upstreamBase}/${encodeURIComponent(eventPrefix)}/_ephemeral/archive-status.json`;
}

function ephemeralZipPath(eventPrefix: string): string {
  return `/${encodeURIComponent(eventPrefix)}/_ephemeral/download-all.zip`;
}

function eventAllZipPath(eventPrefix: string): string {
  return `/${encodeURIComponent(eventPrefix)}/event-all.zip`;
}

function mapRawArchiveStatus(
  raw: Record<string, unknown>,
  manifest: DownloadManifest,
  downloadPath: string,
): EphemeralArchiveStatus {
  const version = manifest.archiveVersion ?? "";
  const archiveVersion = String(raw.archiveVersion ?? raw.archive_version ?? "");
  const statusRaw = String(raw.status ?? "missing").toLowerCase();
  if (archiveVersion && version && archiveVersion !== version) {
    return { status: "stale", archiveVersion: version };
  }
  if (statusRaw === "ready") {
    const deleteAt = raw.deleteAt ? String(raw.deleteAt) : raw.delete_at ? String(raw.delete_at) : undefined;
    if (deleteAt && Date.parse(deleteAt) < Date.now()) {
      return { status: "stale", archiveVersion: version };
    }
    const zipBytes = Number(raw.zipBytes ?? raw.zip_bytes ?? 0) || undefined;
    return {
      status: "ready",
      archiveVersion,
      zipBytes,
      downloadPath,
      deleteAt,
    };
  }
  if (statusRaw === "building") {
    return { status: "building", archiveVersion: version, progress: parseProgress(raw) };
  }
  if (statusRaw === "failed") {
    return {
      status: "failed",
      archiveVersion: version,
      error: String(raw.error ?? "Archive build failed"),
    };
  }
  return { status: "missing", archiveVersion: version };
}

/** Read archive-status.json from the gallery proxy (works in browser without Worker-only routes). */
export async function fetchArchiveStatusForBrowser(
  eventPrefix: string,
  manifest: DownloadManifest,
): Promise<EphemeralArchiveStatus> {
  const url = galleryAssetUrl(eventPrefix, "_ephemeral", "archive-status.json");
  try {
    const res = await fetch(url, { cache: "no-store", credentials: "omit" });
    if (!res.ok) return { status: "missing", archiveVersion: manifest.archiveVersion };
    const raw = (await res.json()) as Record<string, unknown>;
    return mapRawArchiveStatus(raw, manifest, ephemeralZipPath(eventPrefix));
  } catch {
    return { status: "missing", archiveVersion: manifest.archiveVersion };
  }
}

export async function headEventAllZip(eventPrefix: string): Promise<boolean> {
  const path = eventAllZipPath(eventPrefix);
  try {
    const res = await fetch(path, { method: "HEAD", credentials: "omit" });
    return res.ok;
  } catch {
    return false;
  }
}

export { eventAllZipPath };

export async function fetchEphemeralDownloadStatus(
  eventPrefix: string,
  manifest: DownloadManifest,
  bindings: GalleryWorkerEnv,
): Promise<EphemeralArchiveStatus> {
  const env = mergeGalleryWorkerEnv(bindings);
  const delivery = await resolveGalleryDelivery(eventPrefix, env);
  if (!delivery) {
    return { status: "missing", error: "Gallery storage is not configured for this event." };
  }
  const version = manifest.archiveVersion ?? "";
  const statusPath = `/${encodeURIComponent(eventPrefix)}/_ephemeral/archive-status.json`;
  try {
    const res =
      delivery.mode === "platform"
        ? await fetchPlatformGalleryObject(eventPrefix, statusPath, env, { cache: "no-store" })
        : await fetch(ephemeralStatusUrl(delivery.origin, eventPrefix), { cache: "no-store" });
    if (!res.ok) return { status: "missing", archiveVersion: version };
    const raw = (await res.json()) as Record<string, unknown>;
    return mapRawArchiveStatus(raw, manifest, ephemeralZipPath(eventPrefix));
  } catch {
    return { status: "missing", archiveVersion: version };
  }
}

export async function startEphemeralDownloadBuild(
  eventPrefix: string,
  bindings: GalleryWorkerEnv,
): Promise<{ ok: boolean; status?: string; error?: string }> {
  const apiBase = mergeGalleryWorkerEnv(bindings).GALLERY_CONTROL_API_URL?.trim().replace(/\/$/, "");
  if (!apiBase) {
    return { ok: false, error: "Download archive service is not configured (GALLERY_CONTROL_API_URL)." };
  }
  const url = `${apiBase}/v1/public/gallery/download-all/start`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prefix: eventPrefix }),
    });
    const payload = (await res.json().catch(() => ({}))) as { status?: string; message?: string; code?: string };
    if (!res.ok) {
      return { ok: false, error: payload.message ?? `Start failed (${res.status})` };
    }
    return { ok: true, status: payload.status ?? "building" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not start archive build" };
  }
}

export function manifestArchiveVersion(manifest: DownloadManifest): string {
  if (manifest.archiveVersion) return manifest.archiveVersion;
  const files = manifest.files;
  let h = 0;
  for (const f of files) {
    const key = `${f.sessionId}\0${f.name}\0${f.sizeBytes ?? 0}`;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function normalizeManifestWithVersion(raw: object): DownloadManifest {
  const m = normalizeDownloadManifest(raw as Parameters<typeof normalizeDownloadManifest>[0]);
  if (!m.archiveVersion) {
    m.archiveVersion = manifestArchiveVersion(m);
  }
  return m;
}