import { Link } from "@tanstack/react-router";
import type { EventHubManifest } from "@/lib/gallery/types";
import { galleryAssetUrl } from "@/lib/gallery/constants";
import { sessionLabel } from "@/lib/gallery/share-files";
import { GalleryChrome } from "./GalleryChrome";
import { DownloadAllButton } from "./DownloadAllButton";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";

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
  return (
    <GalleryChrome title={manifest.eventName} organizationName={manifest.organizationName}>
      <p className="mt-3 text-sm text-white/55">
        Pick your session, then download your photos. Use the link on each card to share just that session.
      </p>
      {showDownloadAll && downloadManifest && downloadManifest.files.length > 0 ? (
        <DownloadAllButton eventPrefix={eventPrefix} manifest={downloadManifest} />
      ) : null}
      {manifest.sessions.length === 0 ? (
        <p className="mt-8 text-sm text-white/45">No sessions here yet. After guests finish at the booth, their sessions will appear below.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {manifest.sessions.map((s) => {
            const mediaUrl = galleryAssetUrl(eventPrefix, s.sessionId, s.preview);
            const isVideo = s.preview.toLowerCase().endsWith(".mp4");
            return (
              <article
                key={s.sessionId}
                className="relative overflow-hidden rounded-2xl border border-purple-500/15 bg-white/[0.03] shadow-[0_8px_32px_rgba(15,3,30,0.6)]"
              >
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
                  <span className="px-3 pt-2.5 text-xs font-semibold">{sessionLabel(s.sessionId)}</span>
                  <span className="px-3 pb-3 text-[11px] text-purple-200/80">Open & download</span>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </GalleryChrome>
  );
}
