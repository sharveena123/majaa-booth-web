import { GalleryChrome } from "./GalleryChrome";
import type { GalleryShareLinks } from "@/lib/gallery/types";
import {
  animationDownloadMp4Label,
  buildGuestShareDisplayItems,
  captionForFile,
  isPhotostripShareFile,
} from "@/lib/gallery/share-files";
import { galleryAssetUrl } from "@/lib/gallery/constants";
import { cn } from "@/lib/utils";

const figureClass =
  "overflow-hidden rounded-3xl border border-purple-500/15 bg-white/[0.03] p-3.5 shadow-[0_8px_32px_rgba(15,3,30,0.6)]";

/** Matches static bucket CSS: `img.strip,video.strip` */
const stripMediaClass =
  "mx-auto block w-auto max-w-[min(78vw,280px)] max-h-[min(48vh,440px)] rounded-xl object-contain";

const fullMediaClass = "w-full rounded-xl";

const downloadBtnClass =
  "block rounded-full bg-gradient-to-r from-[#9333EA] to-[#C084FC] py-3.5 text-center text-sm font-semibold text-white no-underline";

export function SessionShareView({
  eventName,
  marqueeHeaderText,
  eventPrefix,
  sessionId,
  files,
  shareLinks,
}: {
  eventName: string;
  marqueeHeaderText?: string | null;
  eventPrefix: string;
  sessionId: string;
  files: string[];
  shareLinks?: GalleryShareLinks;
}) {
  const items = buildGuestShareDisplayItems(files);

  return (
    <GalleryChrome title={eventName} marqueeHeaderText={marqueeHeaderText} shareLinks={shareLinks}>
      <p className="mt-3 text-sm text-white/55">Tap and hold to save, or use the download buttons. Reload if photos missing.</p>
      {items.length === 0 ? (
        <p className="mt-8 text-sm text-white/45">Files are still uploading. Refresh in a moment.</p>
      ) : (
        <div className="mt-8 space-y-7">
          {items.map((item) => {
            if (item.kind === "animation") {
              const capFile = item.gif ?? item.mp4!;
              const label = captionForFile(capFile, files);
              const gifUrl = item.gif ? galleryAssetUrl(eventPrefix, sessionId, item.gif) : undefined;
              const mp4Url = item.mp4 ? galleryAssetUrl(eventPrefix, sessionId, item.mp4) : undefined;
              return (
                <figure
                  key={`anim-${item.stem}`}
                  className="overflow-hidden rounded-3xl border border-purple-500/15 bg-white/[0.03] p-3.5 shadow-[0_8px_32px_rgba(15,3,30,0.6)]"
                >
                  <figcaption className="mb-3 text-xs font-semibold uppercase tracking-wide text-purple-200/80">
                    {label}
                  </figcaption>
                  {gifUrl ? (
                    <img
                      src={gifUrl}
                      alt={label}
                      className="w-full rounded-xl"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                    />
                  ) : mp4Url ? (
                    <video src={mp4Url} className="w-full rounded-xl" autoPlay loop muted playsInline />
                  ) : null}
                  <div className="mt-4 flex flex-col gap-2.5">
                    {gifUrl ? (
                      <a href={gifUrl} download className={downloadBtnClass}>
                        Download GIF
                      </a>
                    ) : null}
                    {mp4Url ? (
                      <a
                        href={mp4Url}
                        download
                        className={
                          gifUrl
                            ? "block rounded-full border border-purple-400/35 bg-white/[0.06] py-3.5 text-center text-sm font-semibold text-white no-underline"
                            : downloadBtnClass
                        }
                      >
                        {gifUrl ? animationDownloadMp4Label(item.stem) : "Download MP4"}
                      </a>
                    ) : null}
                  </div>
                </figure>
              );
            }

            const url = galleryAssetUrl(eventPrefix, sessionId, item.file);
            const label = captionForFile(item.file, files);
            const isVideo = item.file.endsWith(".mp4");
            const strip = isPhotostripShareFile(item.file);
            const mediaClass = strip ? stripMediaClass : fullMediaClass;
            return (
              <figure
                key={item.file}
                className={cn(figureClass, strip && "py-[18px]")}
              >
                <figcaption className="mb-3 text-xs font-semibold uppercase tracking-wide text-purple-200/80">
                  {label}
                </figcaption>
                {isVideo ? (
                  <video src={url} className={mediaClass} autoPlay loop muted playsInline controls />
                ) : (
                  <img src={url} alt={label} className={mediaClass} loading="lazy" decoding="async" />
                )}
                <a href={url} download className={`mt-4 ${downloadBtnClass}`}>
                  Download
                </a>
              </figure>
            );
          })}
        </div>
      )}
    </GalleryChrome>
  );
}
