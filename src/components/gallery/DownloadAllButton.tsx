import { useState } from "react";
import JSZip from "jszip";
import { galleryAssetUrl } from "@/lib/gallery/constants";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";

function safeZipStem(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 80) || "event";
}

const STREAMING_ZIP_MIN_FILES = 12;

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

function startStreamingZipDownload(eventPrefix: string, eventName: string) {
  const stem = safeZipStem(eventName);
  const path = `/${encodeURIComponent(eventPrefix)}/download-all.zip`;
  const a = document.createElement("a");
  a.href = path;
  a.download = `${stem}-all.zip`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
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
      triggerBlobDownload(blob, `${safeZipStem(manifest.eventName)}-all.zip`);
      setProgress(`Download started (${added} file${added === 1 ? "" : "s"}). Check your Downloads folder.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      setProgress(`Could not build ZIP (${msg}).`);
    } finally {
      setBusy(false);
      window.setTimeout(() => setProgress(null), 12_000);
    }
  };

  const run = async () => {
    if (manifest.files.length >= STREAMING_ZIP_MIN_FILES) {
      setBusy(true);
      setProgress("Starting download… Keep this tab open until your browser shows the ZIP.");
      try {
        const probe = await fetch(`/${encodeURIComponent(eventPrefix)}/download-all.zip`, { method: "HEAD" });
        if (probe.ok) {
          startStreamingZipDownload(eventPrefix, manifest.eventName);
          return;
        }
      } catch {
        /* local dev without worker route */
      } finally {
        setBusy(false);
      }
      setProgress("Large download needs the deployed gallery app. Try again on majaabooth.my.");
      window.setTimeout(() => setProgress(null), 12_000);
      return;
    }
    await runClientZip();
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => void run()}
        className="rounded-full bg-gradient-to-r from-[#9333EA] to-[#C084FC] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(147,51,234,0.35)] disabled:opacity-55"
      >
        {busy ? "Please wait…" : "Download all"}
      </button>
      {progress ? <p className="text-sm text-purple-200/85">{progress}</p> : null}
    </div>
  );
}