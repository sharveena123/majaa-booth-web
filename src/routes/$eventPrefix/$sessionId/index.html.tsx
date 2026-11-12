import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy booth URLs: …/{sessionId}/index.html */
export const Route = createFileRoute("/$eventPrefix/$sessionId/index/html")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$eventPrefix/$sessionId",
      params: { eventPrefix: params.eventPrefix, sessionId: params.sessionId },
    });
  },
});
