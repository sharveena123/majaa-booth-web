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
  shareLinks?: GalleryShareLinks;
}

export type HubLoadResult =
  | { status: "ok"; manifest: EventHubManifest }
  | { status: "pending" }
  | { status: "not_found" };
