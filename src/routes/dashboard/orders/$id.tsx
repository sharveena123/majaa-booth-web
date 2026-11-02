import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/orders/$id")({
  component: () => <Navigate to="/dashboard" replace />,
});
