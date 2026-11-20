import { createFileRoute, redirect } from "@tanstack/react-router";

/** Optional legacy/static `album.html` → app route. */
export const Route = createFileRoute("/$eventPrefix/album/html")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$eventPrefix/album", params: { eventPrefix: params.eventPrefix } });
  },
});