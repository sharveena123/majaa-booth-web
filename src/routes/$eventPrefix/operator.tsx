import { createFileRoute } from "@tanstack/react-router";
import { EventHubBulkView, eventHubBulkHead, loadEventHubBulk } from "./-eventHubBulk.shared";

/** Operator / kiosk copy link — same session grid plus Download all. */
export const Route = createFileRoute("/$eventPrefix/operator")({
  loader: ({ params, context: { queryClient } }) => loadEventHubBulk(params.eventPrefix, queryClient),
  head: ({ loaderData }) => eventHubBulkHead(loaderData),
  component: OperatorEventHubRoute,
});

function OperatorEventHubRoute() {
  const { hub, downloadManifest } = Route.useLoaderData();
  const { eventPrefix } = Route.useParams();
  return (
    <EventHubBulkView
      hub={hub}
      downloadManifest={downloadManifest}
      eventPrefix={eventPrefix}
      showDownloadAll
    />
  );
}