import type { ReactNode } from "react";
import { GalleryShareHeaderActions } from "./GalleryShareHeaderActions";
import { OrganizationMarquee } from "./OrganizationMarquee";
import type { GalleryShareLinks } from "@/lib/gallery/types";

export function GalleryChrome({
  title,
  organizationName,
  shareLinks,
  children,
}: {
  title: string;
  organizationName?: string | null;
  shareLinks?: GalleryShareLinks;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#07030D] via-[#120722] to-[#1E0B38] text-white">
      <OrganizationMarquee name={organizationName ?? ""} />
      <main className="mx-auto max-w-3xl px-5 py-8 pb-12 md:max-w-4xl md:py-10 md:pb-14">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="bg-gradient-to-r from-[#C084FC] to-[#F0ABFC] bg-clip-text text-2xl font-bold tracking-tight text-transparent md:text-3xl">
            {title}
          </h1>
          <GalleryShareHeaderActions links={shareLinks} />
        </div>
        {children}
      </main>
    </div>
  );
}
