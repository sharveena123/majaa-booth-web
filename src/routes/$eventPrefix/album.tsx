import { createFileRoute } from "@tanstack/react-router";
import { EventHubBulkView, eventHubBulkHead, loadEventHubBulk } from "./-eventHubBulk.shared";

/** Booth kiosk “Event gallery” link (`/album`); same UI as `/operator`. */
export const Route = createFileRoute("/$eventPrefix/album")({
  loader: ({ params, context: { queryClient } }) => loadEventHubBulk(params.eventPrefix, queryClient),
  head: ({ loaderData }) => eventHubBulkHead(loaderData),
  component: AlbumEventHubRoute,
});

function AlbumEventHubRoute() {
  const { hub, downloadManifest } = Route.useLoaderData();
  const { eventPrefix } = Route.useParams();
  return (
    <EventHubBulkView hub={hub} downloadManifest={downloadManifest} eventPrefix={eventPrefix} />
  );
}