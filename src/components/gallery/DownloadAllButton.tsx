import { useState } from "react";
import JSZip from "jszip";
import { galleryAssetUrl } from "@/lib/gallery/constants";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";

function safeZipStem(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 80) || "event";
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

  const run = async () => {
    setBusy(true);
    setProgress("Preparing…");
    try {
      const zip = new JSZip();
      const total = manifest.files.length;
      for (let i = 0; i < total; i++) {
        const f = manifest.files[i]!;
        setProgress(`Downloading ${i + 1} / ${total}…`);
        const url = galleryAssetUrl(eventPrefix, f.sessionId, f.name);
        const res = await fetch(url, { credentials: "omit" });
        if (!res.ok) continue;
        const blob = await res.blob();
        const arc = `${f.bucket}/${f.sessionId}__${f.name}`;
        zip.file(arc, blob);
      }
      setProgress("Building ZIP…");
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${safeZipStem(manifest.eventName)}-all.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setProgress("Could not build ZIP. Try again after the next session upload.");
    } finally {
      setBusy(false);
      window.setTimeout(() => setProgress(null), 4000);
    }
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
