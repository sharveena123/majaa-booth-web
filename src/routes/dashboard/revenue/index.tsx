import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/revenue/")({
  component: () => <Navigate to="/dashboard" replace />,
});
