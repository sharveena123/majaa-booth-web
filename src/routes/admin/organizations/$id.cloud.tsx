import { createFileRoute, Navigate } from "@tanstack/react-router";

/** Cloud & AI settings live on the main organization page. */
export const Route = createFileRoute("/admin/organizations/$id/cloud")({
  component: () => {
    const { id } = Route.useParams();
    return <Navigate to="/admin/organizations/$id" params={{ id }} replace />;
  },
});
