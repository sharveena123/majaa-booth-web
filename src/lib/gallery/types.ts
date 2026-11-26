export interface HubSessionEntry {
  sessionId: string;
  preview: string;
}

export interface GalleryShareLinks {
  websiteUrl?: string;
  whatsappUrl?: string;
}

export interface EventHubManifest {
  eventName: string;
  eventId: string;
  prefix: string;
  updatedAt: string;
  sessions: HubSessionEntry[];
  /** @deprecated Legacy hubs; use marqueeHeaderText. */
  organizationName?: string | null;
  /** Scrolling header on guest pages; empty = hidden. */
  marqueeHeaderText?: string | null;
  shareLinks?: GalleryShareLinks;
}

export type HubLoadResult =
  | { status: "ok"; manifest: EventHubManifest }
  | { status: "pending" }
  | { status: "not_found" };
