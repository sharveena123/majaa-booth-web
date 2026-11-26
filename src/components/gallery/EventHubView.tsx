import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { EventHubManifest } from "@/lib/gallery/types";
import { galleryAssetUrl, gallerySessionPageUrl } from "@/lib/gallery/constants";
import { sessionLabel } from "@/lib/gallery/share-files";
import { GalleryChrome } from "./GalleryChrome";
import { DownloadAllButton } from "./DownloadAllButton";
import { SessionQrDialog } from "./SessionQrDialog";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";

function SessionQrButton({ label, onOpen }: { label: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Show QR code for ${label}`}
      className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/25 bg-[rgba(7,3,13,0.78)] text-white shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-transform active:scale-[0.94]"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpen();
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M21 14v.01M14 21h.01" />
      </svg>
    </button>
  );
}

export function EventHubView({
  manifest,
  eventPrefix,
  downloadManifest,
  showDownloadAll = false,
}: {
  manifest: EventHubManifest;
  eventPrefix: string;
  downloadManifest?: DownloadManifest | null;
  showDownloadAll?: boolean;
}) {
  const [qrSession, setQrSession] = useState<{ sessionId: string; url: string } | null>(null);

  return (
    <GalleryChrome title={manifest.eventName} marqueeHeaderText={manifest.marqueeHeaderText} shareLinks={manifest.shareLinks}>
      <p className="mt-3 text-sm text-white/55">
        Pick your session, then download your photos. Tap the QR on a session to share just that one.
      </p>
      {showDownloadAll && downloadManifest && downloadManifest.files.length > 0 ? (
        <DownloadAllButton eventPrefix={eventPrefix} manifest={downloadManifest} />
      ) : null}
      {manifest.sessions.length === 0 ? (
        <p className="mt-8 text-sm text-white/45">No sessions here yet. After guests finish at the booth, their sessions will appear below.</p>
      ) : (
        <>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {manifest.sessions.map((s) => {
            const mediaUrl = galleryAssetUrl(eventPrefix, s.sessionId, s.preview);
            const isVideo = s.preview.toLowerCase().endsWith(".mp4");
            const label = sessionLabel(s.sessionId);
            return (
              <article
                key={s.sessionId}
                className="relative overflow-hidden rounded-2xl border border-purple-500/15 bg-white/[0.03] shadow-[0_8px_32px_rgba(15,3,30,0.6)]"
              >
                <SessionQrButton
                  label={label}
                  onOpen={() =>
                    setQrSession({
                      sessionId: s.sessionId,
                      url: gallerySessionPageUrl(eventPrefix, s.sessionId),
                    })
                  }
                />
                <Link
                  to="/$eventPrefix/$sessionId"
                  params={{ eventPrefix, sessionId: s.sessionId }}
                  preload="intent"
                  className="flex flex-col text-white no-underline active:opacity-90"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#120722]">
                    {isVideo ? (
                      <video src={mediaUrl} className="h-full w-full object-cover" autoPlay loop muted playsInline />
                    ) : (
                      <img src={mediaUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </div>
                  <span className="px-3 pt-2.5 text-xs font-semibold">{label}</span>
                  <span className="px-3 pb-3 text-[11px] text-purple-200/80">Open & download</span>
                </Link>
              </article>
            );
          })}
        </div>
        <SessionQrDialog
          open={qrSession !== null}
          onOpenChange={(open) => {
            if (!open) setQrSession(null);
          }}
          url={qrSession?.url ?? ""}
        />
        </>
      )}
    </GalleryChrome>
  );
}
