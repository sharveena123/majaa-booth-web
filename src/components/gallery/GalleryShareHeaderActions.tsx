import { ExternalLink, MessageCircle } from "lucide-react";
import type { GalleryShareLinks } from "@/lib/gallery/types";

const btn =
  "inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white no-underline transition hover:bg-white/[0.1]";

export function GalleryShareHeaderActions({ links }: { links?: GalleryShareLinks }) {
  const website = links?.websiteUrl?.trim();
  const whatsapp = links?.whatsappUrl?.trim();
  if (!website && !whatsapp) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      {website ? (
        <a href={website} target="_blank" rel="noopener noreferrer" className={btn}>
          <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
          Visit our website
        </a>
      ) : null}
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={btn} aria-label="Chat on WhatsApp">
          <MessageCircle className="h-4 w-4 text-emerald-400" aria-hidden />
          WhatsApp
        </a>
      ) : null}
    </div>
  );
}
