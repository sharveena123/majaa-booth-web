import { galleryAssetUrl } from "./constants";
import { resolveGalleryAssetOrigin, workerGalleryEnv } from "./resolve-asset-origin";
import { orderGuestShareFiles } from "./share-files";
import { normalizeDownloadManifest, type DownloadManifest } from "./download-manifest";
import type { EventHubManifest, HubLoadResult, HubSessionEntry } from "./types";

async function galleryObjectUrl(prefix: string, ...parts: string[]): Promise<string> {
  const path = [prefix, ...parts].map((p) => encodeURIComponent(p)).join("/");
  const env = workerGalleryEnv();
  if (env && (env.GALLERY_CONTROL_API_URL || env.GALLERY_ASSET_ORIGIN)) {
    const upstream = await resolveGalleryAssetOrigin(prefix, env);
    if (upstream) return `${upstream}/${path}`;
  }
  return galleryAssetUrl(prefix, ...parts);
}

const SESSION_FILE_CANDIDATES = [
  "ai_capture.jpg",
  "ai_photo.jpg",
  "composite.jpg",
  "ai_print.jpg",
  "capture_1.jpg",
  "capture_2.jpg",
  "capture_3.jpg",
  "capture_4.jpg",
  "lenticular_frame_1.jpg",
  "lenticular_frame_2.jpg",
  "lenticular_predefined.jpg",
  "animation.gif",
  "animation.mp4",
  "video.mp4",
  "boomerang.gif",
  "boomerang.mp4",
  "lenticular_preview.gif",
  "lenticular_preview.mp4",
  "lenticular_print.jpg",
  "print.jpg",
] as const;

export async function fetchDownloadManifest(prefix: string): Promise<DownloadManifest | null> {
  const url = await galleryObjectUrl(prefix, "download-manifest.json");
  try {
    const res = await fetch(url, { credentials: "omit", cache: "no-store" });
    if (!res.ok) return null;
    const raw = await res.json();
    return normalizeDownloadManifest(raw);
  } catch {
    return null;
  }
}

export async function fetchEventHub(prefix: string): Promise<HubLoadResult> {
  const url = await galleryObjectUrl(prefix, "hub.json");
  try {
    const res = await fetch(url, { credentials: "omit", cache: "no-store" });
    if (res.status === 404) {
      const indexProbe = await fetch(await galleryObjectUrl(prefix, "index.html"), { method: "HEAD" });
      if (indexProbe.ok) return { status: "pending" };
      return { status: "not_found" };
    }
    if (!res.ok) return { status: "not_found" };
    const raw = (await res.json()) as EventHubManifest & {
      sessions?: (HubSessionEntry & { session_id?: string })[];
    };
    const manifest = normalizeHubManifest(raw);
    if (!manifest?.sessions) return { status: "not_found" };
    return { status: "ok", manifest };
  } catch {
    return { status: "not_found" };
  }
}

export async function probeSessionFiles(prefix: string, sessionId: string): Promise<string[]> {
  const checks = await Promise.all(
    SESSION_FILE_CANDIDATES.map(async (name) => {
      const url = await galleryObjectUrl(prefix, sessionId, name);
      try {
        const res = await fetch(url, { method: "HEAD", credentials: "omit" });
        return res.ok ? name : null;
      } catch {
        return null;
      }
    }),
  );
  return orderGuestShareFiles(checks.filter((n): n is string => n != null));
}

function normalizeHubManifest(
  raw: EventHubManifest & { sessions?: (HubSessionEntry & { session_id?: string })[] },
): EventHubManifest {
  const sessions = (raw.sessions ?? [])
    .map((s) => ({
      sessionId: s.sessionId ?? s.session_id ?? "",
      preview: s.preview ?? "",
    }))
    .filter((s) => s.sessionId);
  sessions.sort((a, b) => b.sessionId.localeCompare(a.sessionId));
  const r = raw as EventHubManifest & {
    gallery_share_website_url?: string;
    gallery_share_whatsapp_url?: string;
    galleryShareWebsiteUrl?: string;
    galleryShareWhatsappUrl?: string;
  };
  const websiteUrl = (r.galleryShareWebsiteUrl ?? r.gallery_share_website_url ?? "").trim();
  const whatsappUrl = (r.galleryShareWhatsappUrl ?? r.gallery_share_whatsapp_url ?? "").trim();
  const shareLinks =
    websiteUrl || whatsappUrl ? { websiteUrl: websiteUrl || undefined, whatsappUrl: whatsappUrl || undefined } : undefined;
  const marqueeRaw =
    (raw as { marqueeHeaderText?: string }).marqueeHeaderText ??
    (raw as { marquee_header_text?: string }).marquee_header_text;
  const orgRaw = raw.organizationName ?? (raw as { organization_name?: string }).organization_name;
  const marqueeHeaderText = (typeof marqueeRaw === "string" ? marqueeRaw : typeof orgRaw === "string" ? orgRaw : "")
    .trim();
  return {
    eventName: raw.eventName ?? (raw as { event_name?: string }).event_name ?? "Gallery",
    eventId: raw.eventId ?? (raw as { event_id?: string }).event_id ?? "",
    prefix: raw.prefix ?? "",
    updatedAt: raw.updatedAt ?? (raw as { updated_at?: string }).updated_at ?? "",
    sessions,
    marqueeHeaderText: marqueeHeaderText || undefined,
    shareLinks,
  };
}
