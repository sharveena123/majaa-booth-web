import { createFileRoute, notFound } from "@tanstack/react-router";
import { probeSessionFiles } from "@/lib/gallery/api";
import { galleryHubQueryOptions } from "@/lib/gallery/queries";
import { GalleryNotFound } from "@/components/gallery/GalleryNotFound";
import { SessionSharePending } from "@/components/gallery/SessionSharePending";
import { SessionShareView } from "@/components/gallery/SessionShareView";
import { GALLERY_RESERVED_SESSION_SEGMENTS } from "@/lib/gallery/object-path";

export const Route = createFileRoute("/$eventPrefix/$sessionId/")({
  beforeLoad: ({ params }) => {
    if (GALLERY_RESERVED_SESSION_SEGMENTS.has(params.sessionId.toLowerCase())) throw notFound();
  },
  pendingMinMs: 0,
  pendingComponent: SessionSharePending,
  loader: async ({ params, context: { queryClient } }) => {
    const hubPromise = queryClient.ensureQueryData(galleryHubQueryOptions(params.eventPrefix));
    const filesPromise = probeSessionFiles(params.eventPrefix, params.sessionId);
    const [hub, files] = await Promise.all([hubPromise, filesPromise]);
    if (hub.status !== "ok") return { hub, files: [] as string[] };
    const inHub = hub.manifest.sessions.some((s) => s.sessionId === params.sessionId);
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
      marqueeHeaderText={data.hub.manifest.marqueeHeaderText}
      eventPrefix={eventPrefix}
      sessionId={sessionId}
      files={data.files}
      shareLinks={data.hub.manifest.shareLinks}
    />
  );
}
