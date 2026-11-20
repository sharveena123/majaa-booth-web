import { createFileRoute } from "@tanstack/react-router";
import { fetchEventHub } from "@/lib/gallery/api";
import { primeGalleryHubCache } from "@/lib/gallery/queries";
import { EventHubView } from "@/components/gallery/EventHubView";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";

export const Route = createFileRoute("/$eventPrefix/")({
  loader: async ({ params, context: { queryClient } }) => {
    const hub = await fetchEventHub(params.eventPrefix);
    primeGalleryHubCache(queryClient, params.eventPrefix, hub);
    return { hub };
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
  component: EventHubRoute,
});

function EventHubRoute() {
  const { hub } = Route.useLoaderData();
  const { eventPrefix } = Route.useParams();
  if (hub.status === "not_found") return <GalleryNotFound />;
  if (hub.status === "pending") return <GalleryNotFound variant="pending" />;
  return <EventHubView manifest={hub.manifest} eventPrefix={eventPrefix} />;
}
