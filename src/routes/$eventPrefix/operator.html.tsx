import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy booth URLs: …/operator.html */
export const Route = createFileRoute("/$eventPrefix/operator/html")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$eventPrefix/operator", params: { eventPrefix: params.eventPrefix } });
  },
});
