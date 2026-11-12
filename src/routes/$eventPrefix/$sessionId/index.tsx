import { createFileRoute, notFound } from "@tanstack/react-router";
import { fetchEventHub, probeSessionFiles } from "@/lib/gallery/api";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";
import { SessionShareView } from "@/components/gallery/SessionShareView";
import { GALLERY_RESERVED_SESSION_SEGMENTS } from "@/lib/gallery/object-path";

export const Route = createFileRoute("/$eventPrefix/$sessionId/")({
  beforeLoad: ({ params }) => {
    if (GALLERY_RESERVED_SESSION_SEGMENTS.has(params.sessionId.toLowerCase())) throw notFound();
  },
  loader: async ({ params }) => {
    const hub = await fetchEventHub(params.eventPrefix);
    if (hub.status !== "ok") return { hub, files: [] as string[] };
    const inHub = hub.manifest.sessions.some((s) => s.sessionId === params.sessionId);
    const files = await probeSessionFiles(params.eventPrefix, params.sessionId);
    return { hub, files, inHub };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title:
          loaderData?.hub.status === "ok"
            ? `${loaderData.hub.manifest.eventName} — Your photos · MajaaBooth`
            : "Your photos · MajaaBooth",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SessionShareRoute,
});

function SessionShareRoute() {
  const data = Route.useLoaderData();
  const { eventPrefix, sessionId } = Route.useParams();

  if (data.hub.status === "not_found") return <GalleryNotFound />;
  if (data.hub.status === "pending") return <GalleryNotFound variant="pending" />;
  if (!data.inHub && data.files.length === 0) return <GalleryNotFound />;

  return (
    <SessionShareView
      eventName={data.hub.manifest.eventName}
      eventPrefix={eventPrefix}
      sessionId={sessionId}
      files={data.files}
      shareLinks={data.hub.manifest.shareLinks}
    />
  );
}
