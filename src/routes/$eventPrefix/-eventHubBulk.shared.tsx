import type { QueryClient } from "@tanstack/react-query";
import { fetchDownloadManifest, fetchEventHub } from "@/lib/gallery/api";
import { primeGalleryHubCache } from "@/lib/gallery/queries";
import { EventHubView } from "@/components/gallery/EventHubView";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";
import type { DownloadManifest } from "@/lib/gallery/download-manifest";
import type { HubLoadResult } from "@/lib/gallery/types";

export async function loadEventHubBulk(
  eventPrefix: string,
  queryClient?: QueryClient,
  opts?: { includeDownloadManifest?: boolean },
) {
  const includeManifest = opts?.includeDownloadManifest !== false;
  const [hub, downloadManifest] = await Promise.all([
    fetchEventHub(eventPrefix),
    includeManifest ? fetchDownloadManifest(eventPrefix) : Promise.resolve(null),
  ]);
  if (queryClient) {
    primeGalleryHubCache(queryClient, eventPrefix, hub);
  }
  return { hub, downloadManifest };
}

export function eventHubBulkHead(loaderData?: { hub: HubLoadResult }) {
  return {
    meta: [
      {
        title:
          loaderData?.hub.status === "ok"
            ? `${loaderData.hub.manifest.eventName} · MajaaBooth`
            : "Gallery · MajaaBooth",
      },
      { name: "robots", content: "noindex" },
    ],
  };
}

export function EventHubBulkView({
  hub,
  downloadManifest,
  eventPrefix,
  showDownloadAll = false,
}: {
  hub: HubLoadResult;
  downloadManifest: DownloadManifest | null;
  eventPrefix: string;
  showDownloadAll?: boolean;
}) {
  if (hub.status === "not_found") return <GalleryNotFound />;
  if (hub.status === "pending") return <GalleryNotFound variant="pending" />;
  return (
    <EventHubView
      manifest={hub.manifest}
      eventPrefix={eventPrefix}
      downloadManifest={downloadManifest}
      showDownloadAll={showDownloadAll}
    />
  );
}