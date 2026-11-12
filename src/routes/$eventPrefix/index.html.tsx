import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy booth URLs: …/index.html */
export const Route = createFileRoute("/$eventPrefix/index/html")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$eventPrefix", params: { eventPrefix: params.eventPrefix } });
  },
});
