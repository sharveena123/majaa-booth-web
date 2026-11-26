import { ExternalLink, MessageCircle } from "lucide-react";
import type { GalleryShareLinks } from "@/lib/gallery/types";

const btnBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold no-underline transition active:opacity-90";

const btnWebsite = [
  btnBase,
  "border-purple-300/50 bg-gradient-to-r from-[#6D28D9] via-[#9333EA] to-[#A855F7] text-white",
  "shadow-[0_0_22px_rgba(147,51,234,0.5),inset_0_1px_0_rgba(255,255,255,0.18)]",
  "hover:brightness-110",
  "animate-share-float",
].join(" ");

const btnWhatsapp = [
  btnBase,
  "border-transparent bg-[#25D366] text-slate-950",
  "shadow-[0_0_20px_rgba(37,211,102,0.45)]",
  "hover:brightness-105",
  "animate-share-float [animation-delay:0.55s]",
].join(" ");

export function GalleryShareHeaderActions({ links }: { links?: GalleryShareLinks }) {
  const website = links?.websiteUrl?.trim();
  const whatsapp = links?.whatsappUrl?.trim();
  if (!website && !whatsapp) return null;

  return (
    <div className="flex flex-wrap items-center justify-start gap-2.5 sm:shrink-0 sm:justify-end">
      {website ? (
        <a href={website} target="_blank" rel="noopener noreferrer" className={btnWebsite}>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden />
          Visit our website
        </a>
      ) : null}
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={btnWhatsapp}
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle className="h-4 w-4 shrink-0 text-slate-950" aria-hidden />
          WhatsApp Us
        </a>
      ) : null}
    </div>
  );
}