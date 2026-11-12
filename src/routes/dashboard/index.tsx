import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Monitor, Sparkles } from "lucide-react";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { ConnectivityBadge, LockBadge } from "@/components/dashboard/StatusBadge";
import { subscriberNav } from "@/components/dashboard/dashboard-nav";
import { useOrganizationId } from "@/hooks/use-org-id";
import { api, isMockApi } from "@/lib/api/client";
import { useBoothMetricsRefetch } from "@/hooks/use-booth-metrics-refetch";
import type { DashboardMetrics } from "@/lib/api/types";
import { LoadingFade } from "@/components/ui/LoadingFade";
import { useAuth } from "@/contexts/auth-context";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardOverviewPage,
});

function workspaceIsEmpty(data: DashboardMetrics | undefined): boolean {
  if (!data) return false;
  return data.totalMachines === 0;
}

function DashboardOverviewPage() {
  const refetchInterval = useBoothMetricsRefetch();
  const orgId = useOrganizationId();
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard-metrics", orgId],
    queryFn: () => api.getDashboardMetrics(orgId),
    enabled: !!orgId,
    refetchInterval,
  });

  const showEmptyHero = !isMockApi && !isLoading && workspaceIsEmpty(data);

  return (
    <DashboardLayout
      variant="subscriber"
      nav={subscriberNav}
      title="Overview"
      breadcrumb={`Welcome back, ${user?.name ?? "there"}`}
    >
      {isError && (
        <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Could not load dashboard metrics.
        </p>
      )}

      <LoadingFade loading={isLoading && !data}>
        {showEmptyHero ? (
          <DashboardEmptyState userName={user?.name} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard label="Total Machines" value={String(data?.totalMachines ?? 0)} icon={Monitor} />
              <StatCard
                label="Online Machines"
                value={String(data?.onlineMachines ?? 0)}
                hint={isMockApi ? "Simulated connectivity (demo)" : "From device heartbeats"}
                icon={Monitor}
              />
              <StatCard label="AI Photos Generated" value={String(data?.aiPhotosGenerated ?? 0)} icon={Sparkles} />
            </div>

            <section className="glass mt-6 rounded-2xl p-5">
              <h2 className="text-sm font-semibold">Machines</h2>
              <p className="text-xs text-muted-foreground">
                {isMockApi ? "Read-only · demo heartbeats" : "Booths linked to your organization"}
              </p>
              <ul className="mt-4 space-y-3">
                {(data?.machineSummaries ?? []).map((m) => (
                  <li key={m.id} className="rounded-xl border border-border bg-background/40 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <Link to="/dashboard/machines/$id" params={{ id: m.id }} className="text-sm font-medium hover:text-primary-glow">
                        {m.name}
                      </Link>
                      <ConnectivityBadge status={m.connectivity} lastOnlineAt={m.lastOnlineAt} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <LockBadge locked={m.locked} />
                      <span className="text-xs text-muted-foreground">{m.aiPhotosGenerated} AI photos</span>
                    </div>
                  </li>
                ))}
                {!data?.machineSummaries.length && (
                  <p className="text-sm text-muted-foreground">No machines linked yet. Ask MajaaBooth support to link your booth to this organization.</p>
                )}
              </ul>
            </section>
          </>
        )}
      </LoadingFade>
    </DashboardLayout>
  );
}
