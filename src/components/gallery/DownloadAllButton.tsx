import { useState } from "react";
import JSZip from "jszip";
import {
  describeArchiveBuildProgress,
  eventAllZipPath,
  fetchArchiveStatusForBrowser,
  headEventAllZip,
  type ArchiveBuildProgress,
} from "@/lib/gallery/ephemeral-download";
import { DEFAULT_GALLERY_CONTROL_API_URL } from "@/lib/gallery/resolve-asset-origin";
import { galleryAssetUrl } from "@/lib/gallery/constants";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";
import { CLOUD_BUILD_MAX_BYTES, manifestTotalBytes, useCloudEphemeralZip } from "@/lib/gallery/download-all-policy";

function safeZipStem(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 80) || "event";
}

const EVENT_ALL_ZIP_MAX_BYTES = 350_000_000;
const POLL_MS = 2000;
/** ~5 minutes before giving up on cloud build */
const POLL_MAX_ATTEMPTS = 150;
const STUCK_WITHOUT_STATUS_ATTEMPTS = 30;

type EphemeralStatus = {
  status: string;
  downloadPath?: string;
  zipBytes?: number;
  error?: string;
  progress?: ArchiveBuildProgress;
};

function triggerFileDownload(path: string, filename: string) {
  const a = document.createElement("a");
  a.href = path;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 120_000);
}

function buildingMessage(status: EphemeralStatus, waitingForStatus: boolean): string {
  const detailed = describeArchiveBuildProgress(status.progress);
  if (detailed) return detailed;
  if (waitingForStatus) return "Build started — waiting for cloud status…";
  if (status.status === "building") return "Preparing archive on cloud storage…";
  return "Preparing archive…";
}

async function fetchDownloadAllStatus(eventPrefix: string, manifest: DownloadManifest): Promise<EphemeralStatus> {
  try {
    const res = await fetch(`/${encodeURIComponent(eventPrefix)}/download-all/status`, { cache: "no-store" });
    if (res.ok) return (await res.json()) as EphemeralStatus;
  } catch {
    /* Vite dev: route may not exist */
  }
  return fetchArchiveStatusForBrowser(eventPrefix, manifest);
}

async function startDownloadAllBuild(eventPrefix: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/${encodeURIComponent(eventPrefix)}/download-all/start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    if (res.ok) return { ok: true };
    if (res.status !== 404) return { ok: false, error: body.message ?? `Start failed (${res.status})` };
  } catch {
    /* fall through to control API */
  }
  const api = DEFAULT_GALLERY_CONTROL_API_URL.replace(/\/$/, "");
  try {
    const res = await fetch(`${api}/v1/public/gallery/download-all/start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prefix: eventPrefix }),
    });
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) return { ok: false, error: body.message ?? `Start failed (${res.status})` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not start archive build" };
  }
}

export function DownloadAllButton({
  eventPrefix,
  manifest,
}: {
  eventPrefix: string;
  manifest: DownloadManifest;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  if (manifest.files.length === 0) return null;

  const totalBytes = manifestTotalBytes(manifest);
  const cloudZip = useCloudEphemeralZip(manifest);
  const zipStem = safeZipStem(manifest.eventName);
  const zipName = `${zipStem}-all.zip`;

  const runClientZip = async () => {
    setBusy(true);
    setProgress("Preparing…");
    try {
      const zip = new JSZip();
      const total = manifest.files.length;
      let added = 0;
      for (let i = 0; i < total; i++) {
        const f = manifest.files[i]!;
        setProgress(`Downloading ${i + 1} / ${total}…`);
        const url = galleryAssetUrl(eventPrefix, f.sessionId, f.name);
        const res = await fetch(url, { credentials: "omit" });
        if (!res.ok) continue;
        const blob = await res.blob();
        zip.file(`${f.bucket}/${f.sessionId}__${f.name}`, blob);
        added += 1;
      }
      if (added === 0) {
        setProgress("No files could be downloaded. Open a session and save photos individually.");
        return;
      }
      setProgress("Building ZIP…");
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      triggerBlobDownload(blob, zipName);
      setProgress(`Download started (${added} file${added === 1 ? "" : "s"}). Check your Downloads folder.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      setProgress(`Could not build ZIP (${msg}).`);
    } finally {
      setBusy(false);
      window.setTimeout(() => setProgress(null), 12_000);
    }
  };

  const runEphemeralDownload = async () => {
    setBusy(true);
    const boothOnly = totalBytes > CLOUD_BUILD_MAX_BYTES;
    try {
      if (totalBytes <= EVENT_ALL_ZIP_MAX_BYTES && (await headEventAllZip(eventPrefix))) {
        triggerFileDownload(eventAllZipPath(eventPrefix), zipName);
        setProgress("Download started (pre-built archive from booth sync).");
        return;
      }

      let status = await fetchDownloadAllStatus(eventPrefix, manifest);
      if (status.status === "ready" && status.downloadPath) {
        triggerFileDownload(status.downloadPath, zipName);
        setProgress("Download started. Check your browser’s download bar.");
        return;
      }

      let waitingForStatus = false;
      if (status.status === "stale" || status.status === "missing" || status.status === "failed") {
        if (boothOnly) {
          const gb = (totalBytes / 1e9).toFixed(1);
          setProgress(
            status.error ??
              `This event is ~${gb} GB. Cloud cannot build it here. In the booth app: Event settings → Cloud sync → Build guest download ZIP, then press Download all again.`,
          );
          return;
        }
        setProgress("Starting archive on cloud storage…");
        const started = await startDownloadAllBuild(eventPrefix);
        if (!started.ok) {
          setProgress(started.error ?? "Could not start archive build.");
          return;
        }
        waitingForStatus = true;
      } else if (status.status === "building") {
        setProgress(buildingMessage(status, false));
      }

      for (let i = 0; i < POLL_MAX_ATTEMPTS; i++) {
        await new Promise((r) => window.setTimeout(r, POLL_MS));
        status = await fetchDownloadAllStatus(eventPrefix, manifest);
        if (waitingForStatus && status.status === "missing" && i >= STUCK_WITHOUT_STATUS_ATTEMPTS) {
          setProgress(
            "Cloud build did not start. In Majaa admin, set org Cloud & R2 keys, then sync the event hub from the booth and try again.",
          );
          return;
        }
        if (status.status === "ready" && status.downloadPath) {
          triggerFileDownload(status.downloadPath, zipName);
          const gb = status.zipBytes ? ` (${(status.zipBytes / 1e9).toFixed(2)} GB)` : "";
          setProgress(`Download started${gb}. Extra copy is removed automatically after the download window.`);
          return;
        }
        if (status.status === "failed") {
          setProgress(status.error ?? "Archive build failed.");
          return;
        }
        if (status.status === "building") {
          waitingForStatus = false;
          setProgress(buildingMessage(status, false));
        } else if (waitingForStatus) {
          setProgress(buildingMessage(status, true));
        }
      }
      setProgress(
        status.error ??
          "Archive timed out. Sync the event hub from the booth, or use booth App → build download ZIP for this event.",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      setProgress(`Download all failed (${msg}).`);
    } finally {
      setBusy(false);
      window.setTimeout(() => setProgress(null), 20_000);
    }
  };

  const run = async () => {
    if (!cloudZip) {
      await runClientZip();
      return;
    }
    await runEphemeralDownload();
  };

  const totalLabel =
    totalBytes > 0 ? ` · ~${(totalBytes / 1e6).toFixed(0)} MB` : ` · ${manifest.files.length} files`;

  return (
    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <button
        type="button"
        disabled={busy}
        onClick={() => void run()}
        className="rounded-full bg-gradient-to-r from-[#9333EA] to-[#C084FC] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(147,51,234,0.35)] disabled:opacity-55"
      >
        {busy ? "Please wait…" : "Download all"}
      </button>
      {progress ? (
        <p className="text-sm text-purple-200/85" role="status" aria-live="polite">
          {progress}
        </p>
      ) : cloudZip ? (
        <p className="text-sm text-purple-200/70">One ZIP{totalLabel} (cloud)</p>
      ) : (
        <p className="text-sm text-purple-200/70">One ZIP{totalLabel}</p>
      )}
    </div>
  );
}