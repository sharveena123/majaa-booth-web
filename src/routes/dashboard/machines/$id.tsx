import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { ConfigSourceBadge } from "@/components/admin/ConfigSourceBadge";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ConnectivityBadge, LockBadge } from "@/components/dashboard/StatusBadge";
import { subscriberNav } from "@/components/dashboard/dashboard-nav";
import { useOrganizationId } from "@/hooks/use-org-id";
import { api, isRealApi } from "@/lib/api/client";
import { useBoothMetricsRefetch } from "@/hooks/use-booth-metrics-refetch";
import { deviceConnectivity } from "@/lib/api/mock-store";
import type { AiConfigInput, CloudConfigInput } from "@/lib/api/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingFade } from "@/components/ui/LoadingFade";
import { toast } from "sonner";
import type { DevicePatch } from "@/lib/api/types";

export const Route = createFileRoute("/dashboard/machines/$id")({
  component: MachineDetailPage,
});

function MachineDetailPage() {
  const refetchInterval = useBoothMetricsRefetch();
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const orgId = useOrganizationId();
  const qc = useQueryClient();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [replaceCode, setReplaceCode] = useState("");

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
    onSuccess: configDone("Cloud gallery override saved for this machine"),
    onError,
  });
  const clearCloud = useMutation({
    mutationFn: () => api.clearOrgDeviceCloudConfig(orgId, id),
    onSuccess: configDone("Override removed — this booth uses your organization cloud gallery settings"),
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

  const updateLabel = useMutation({
    mutationFn: (patch: Pick<DevicePatch, "name">) => api.updateOrgDevice(orgId, id, patch),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["machine", id, orgId] });
      qc.invalidateQueries({ queryKey: ["machines", orgId] });
      qc.invalidateQueries({ queryKey: ["dashboard-metrics", orgId] });
      setNameDraft(null);
      toast.success("Machine label saved. The booth shows it after the next licence check.");
    },
    onError,
  });

  const replaceMutation = useMutation({
    mutationFn: () => api.replaceOrgDevice(orgId, id, { newCode: replaceCode }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["machines", orgId] });
      qc.invalidateQueries({ queryKey: ["dashboard-metrics", orgId] });
      qc.invalidateQueries({ queryKey: ["machine", d.id, orgId] });
      setReplaceCode("");
      toast.success("Machine replaced. Open the new booth on the replacement PC if needed.");
      navigate({ to: "/dashboard/machines/$id", params: { id: d.id } });
    },
    onError,
  });

  const conn = data ? deviceConnectivity(data.lastOnlineAt) : "offline";
  const displayName = nameDraft ?? data?.name ?? "";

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
              <ConnectivityBadge status={conn} lastOnlineAt={data.lastOnlineAt} />
              <LockBadge locked={data.locked} />
            </div>
            <div className="mt-5 border-t border-border pt-5">
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Machine label</label>
              <p className="mt-1 text-xs text-muted-foreground">
                Shown in MajaaBooth and in App settings → Licence on this booth.
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Input
                  value={displayName}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="bg-background/60"
                  placeholder="e.g. Mid Valley · Unit 2"
                />
                <Button
                  variant="secondary"
                  disabled={
                    !displayName.trim() ||
                    displayName.trim() === data.name ||
                    updateLabel.isPending
                  }
                  onClick={() => updateLabel.mutate({ name: displayName.trim() })}
                >
                  Save label
                </Button>
              </div>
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
                <h3 className="mb-3 flex flex-wrap items-center gap-2 text-sm font-medium">
                  Cloud gallery bucket
                  <ConfigSourceBadge source={config?.cloud.source} configured={config?.cloud.configured} />
                </h3>
                <CloudConfigForm
                  current={config?.cloud.configured ? config.cloud : undefined}
                  source={config?.cloud.source}
                  saving={saveCloud.isPending || clearCloud.isPending}
                  onSave={(v) => saveCloud.mutateAsync(v)}
                  onClear={config?.cloud.source === "device" ? () => clearCloud.mutate() : undefined}
                  clearLabel="Use organization default"
                />
              </div>
              <div>
                <h3 className="mb-3 flex flex-wrap items-center gap-2 text-sm font-medium">
                  Workers AI
                  <ConfigSourceBadge source={config?.ai.source} configured={config?.ai.configured} />
                </h3>
                <AiConfigForm
                  current={config?.ai.configured ? config.ai : undefined}
                  source={config?.ai.source}
                  saving={saveAi.isPending || clearAi.isPending}
                  onSave={(v) => saveAi.mutateAsync(v)}
                  onClear={config?.ai.source === "device" ? () => clearAi.mutate() : undefined}
                  clearLabel="Use organization default"
                />
              </div>
            </div>
          </section>

          <section className="glass rounded-2xl p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Replace machine</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Put Majaa Booth on the new PC, open App settings → Licence, and enter the six-digit pairing code shown there.
              Replacing moves this licence, label, and overrides to that booth; the old PC stops working immediately.
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="New 6-digit code"
                maxLength={6}
                inputMode="numeric"
                value={replaceCode}
                onChange={(e) => setReplaceCode(e.target.value.replace(/\D/g, ""))}
                className="max-w-xs bg-background/60"
              />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="secondary" disabled={replaceCode.length !== 6 || replaceMutation.isPending}>
                    Replace machine
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="border-border bg-deep">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Replace this machine?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The booth showing the new code takes over this licence, name, lock state, entitlements, and cloud/AI
                      overrides. This machine&apos;s token stops working immediately.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => replaceMutation.mutate()}>Confirm replace</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </section>
        </div>
        )}
      </LoadingFade>
    </DashboardLayout>
  );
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
