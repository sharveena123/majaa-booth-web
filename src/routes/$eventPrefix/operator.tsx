import { createFileRoute } from "@tanstack/react-router";
import { fetchDownloadManifest, fetchEventHub } from "@/lib/gallery/api";
import { EventHubView } from "@/components/gallery/EventHubView";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";

/** Operator / kiosk copy link — same session grid plus Download all. */
export const Route = createFileRoute("/$eventPrefix/operator")({
  loader: async ({ params }) => {
    const [hub, downloadManifest] = await Promise.all([
      fetchEventHub(params.eventPrefix),
      fetchDownloadManifest(params.eventPrefix),
    ]);
    return { hub, downloadManifest };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title:
          loaderData?.hub.status === "ok"
            ? `${loaderData.hub.manifest.eventName} · MajaaBooth`
            : "Gallery · MajaaBooth",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OperatorEventHubRoute,
});

function OperatorEventHubRoute() {
  const { hub, downloadManifest } = Route.useLoaderData();
  const { eventPrefix } = Route.useParams();
  if (hub.status === "not_found") return <GalleryNotFound />;
  if (hub.status === "pending") return <GalleryNotFound variant="pending" />;
  return (
    <EventHubView
      manifest={hub.manifest}
      eventPrefix={eventPrefix}
      downloadManifest={downloadManifest}
      showDownloadAll
    />
  );
}
