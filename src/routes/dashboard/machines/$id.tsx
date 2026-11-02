import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ConnectivityBadge, LockBadge } from "@/components/dashboard/StatusBadge";
import { subscriberNav } from "@/components/dashboard/dashboard-nav";
import { useOrganizationId } from "@/hooks/use-org-id";
import { api, isRealApi } from "@/lib/api/client";
import { useBoothMetricsRefetch } from "@/hooks/use-booth-metrics-refetch";
import { deviceConnectivity } from "@/lib/api/mock-store";
import type { AiConfigInput, CloudConfigInput, ConfigSource } from "@/lib/api/types";
import { LoadingFade } from "@/components/ui/LoadingFade";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/machines/$id")({
  component: MachineDetailPage,
});

function MachineDetailPage() {
  const refetchInterval = useBoothMetricsRefetch();
  const { id } = Route.useParams();
  const orgId = useOrganizationId();
  const qc = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["machine", id, orgId],
    queryFn: async () => {
      const device = await api.getDevice(id);
      if (!isRealApi && device.organizationId !== orgId) throw new Error("Not found");
      return device;
    },
    enabled: !!orgId,
    refetchInterval,
  });

  const { data: config } = useQuery({
    queryKey: ["org-device-config", orgId, id],
    queryFn: () => api.getOrgDeviceConfig(orgId, id),
    enabled: !!orgId && !!id,
  });

  const invalidateConfig = () => qc.invalidateQueries({ queryKey: ["org-device-config", orgId, id] });
  const onError = (err: { message?: string }) => toast.error(err.message ?? "Update failed");
  const configDone = (msg: string) => () => {
    invalidateConfig();
    toast.success(msg);
  };

  const saveCloud = useMutation({
    mutationFn: (v: CloudConfigInput) => api.saveOrgDeviceCloudConfig(orgId, id, v),
    onSuccess: configDone("R2 override saved for this machine"),
    onError,
  });
  const clearCloud = useMutation({
    mutationFn: () => api.clearOrgDeviceCloudConfig(orgId, id),
    onSuccess: configDone("Override removed — this booth uses your organization R2 settings"),
    onError,
  });
  const saveAi = useMutation({
    mutationFn: (v: AiConfigInput) => api.saveOrgDeviceAiConfig(orgId, id, v),
    onSuccess: configDone("AI override saved for this machine"),
    onError,
  });
  const clearAi = useMutation({
    mutationFn: () => api.clearOrgDeviceAiConfig(orgId, id),
    onSuccess: configDone("Override removed — this booth uses your organization AI settings"),
    onError,
  });

  const conn = data ? deviceConnectivity(data.lastOnlineAt) : "offline";

  return (
    <DashboardLayout
      variant="subscriber"
      nav={subscriberNav}
      title={data?.name ?? "Machine"}
      breadcrumb="Machines › Detail"
    >
      {isError && <p className="text-destructive">Machine not found or not authorized.</p>}
      <LoadingFade loading={isLoading && !data}>
        {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-2xl p-5">
            <div className="flex flex-wrap gap-2">
              <ConnectivityBadge status={conn} />
              <LockBadge locked={data.locked} />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label="Device ID" value={data.id} />
              <Row label="License" value={data.licenseStatus} />
              <Row label="Last online" value={format(parseISO(data.lastOnlineAt), "d MMM yyyy, HH:mm")} />
              <Row label="AI photos generated" value={String(data.aiPhotosGenerated)} />
            </dl>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-sm font-semibold">Allowed features</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <FeatureRow label="Photo" enabled={data.features.photo} />
              <FeatureRow label="Video" enabled={data.features.video} />
              <FeatureRow label="Lenticular" enabled={data.features.lenticular} />
              <FeatureRow label="AI Photobooth" enabled={data.features.aiPhotobooth} />
            </ul>
          </section>

          <section className="glass rounded-2xl p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Cloud & AI for this machine</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Leave blank to use your organization defaults from Settings. Saving here applies only to this booth.
            </p>
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                  R2 bucket <SourceBadge source={config?.cloud.source} />
                </h3>
                <CloudConfigForm
                  current={config?.cloud.source === "device" ? config.cloud : { configured: false }}
                  saving={saveCloud.isPending || clearCloud.isPending}
                  onSave={(v) => saveCloud.mutateAsync(v)}
                  onClear={() => clearCloud.mutate()}
                  clearLabel="Use organization default"
                />
                {config?.cloud.source === "organization" && config.cloud.configured && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Using organization bucket {config.cloud.bucketName}. Save here to override for this machine only.
                  </p>
                )}
              </div>
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                  Workers AI <SourceBadge source={config?.ai.source} />
                </h3>
                <AiConfigForm
                  current={config?.ai.source === "device" ? config.ai : { configured: false }}
                  saving={saveAi.isPending || clearAi.isPending}
                  onSave={(v) => saveAi.mutateAsync(v)}
                  onClear={() => clearAi.mutate()}
                  clearLabel="Use organization default"
                />
                {config?.ai.source === "organization" && config.ai.configured && (
                  <p className="mt-3 text-xs text-muted-foreground">Using organization AI settings. Save here to override.</p>
                )}
              </div>
            </div>
          </section>
        </div>
        )}
      </LoadingFade>
    </DashboardLayout>
  );
}

function SourceBadge({ source }: { source: ConfigSource | undefined }) {
  if (!source || source === "none") return <span className="text-xs font-normal text-muted-foreground">· not set</span>;
  if (source === "organization") return <span className="text-xs font-normal text-primary-glow">· organization</span>;
  return <span className="text-xs font-normal text-amber-200/90">· this machine</span>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium capitalize">{value}</dd>
    </div>
  );
}

function FeatureRow({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <li className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
      <span>{label}</span>
      <span className={enabled ? "text-primary-glow" : "text-muted-foreground"}>{enabled ? "Allowed" : "Not entitled"}</span>
    </li>
  );
}
