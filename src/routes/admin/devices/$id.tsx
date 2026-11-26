import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ConnectivityBadge, LockBadge } from "@/components/dashboard/StatusBadge";
import { adminNav } from "@/components/dashboard/dashboard-nav";
import { ConfigSourceBadge } from "@/components/admin/ConfigSourceBadge";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { api } from "@/lib/api/client";
import { useBoothMetricsRefetch } from "@/hooks/use-booth-metrics-refetch";
import { deviceConnectivity } from "@/lib/api/mock-store";
import type { AiConfigInput, CloudConfigInput, DevicePatch, ManualSyncKeyIssue } from "@/lib/api/types";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { LoadingFade } from "@/components/ui/LoadingFade";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/devices/$id")({
  component: AdminDeviceDetailPage,
});

function AdminDeviceDetailPage() {
  const refetchInterval = useBoothMetricsRefetch();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [replaceCode, setReplaceCode] = useState("");
  const [linkedEmail, setLinkedEmail] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [issuedKey, setIssuedKey] = useState<ManualSyncKeyIssue | null>(null);

  const { data: device, isLoading } = useQuery({
    queryKey: ["device", id],
    queryFn: () => api.getDevice(id),
    refetchInterval,
  });

  const { data: config } = useQuery({
    queryKey: ["device-config", id],
    queryFn: () => api.getDeviceConfig(id),
  });

  const { data: orgs } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => api.listOrganizations(),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["device", id] });
    qc.invalidateQueries({ queryKey: ["device-config", id] });
    qc.invalidateQueries({ queryKey: ["devices"] });
    qc.invalidateQueries({ queryKey: ["admin-overview"] });
  };

  const onError = (err: { message?: string }) => toast.error(err.message ?? "Update failed");

  const updateMutation = useMutation({
    mutationFn: (patch: DevicePatch) => api.updateDevice(id, patch),
    onSuccess: (d, patch) => {
      invalidate();
      if (patch.linkedEmail !== undefined) setLinkedEmail(null);
      const movedOrg = device && patch.organizationId !== undefined && d.organizationId !== device.organizationId;
      const movedLink = device && patch.linkedEmail !== undefined && d.organizationId !== device.organizationId;
      toast.success(
        movedOrg
          ? `Organization updated`
          : movedLink
            ? `Linked and moved to ${d.organizationName ?? "the account's organization"}`
            : "Device updated. The booth applies it at its next check-in.",
      );
    },
    onError,
  });

  const invalidateConfig = () => qc.invalidateQueries({ queryKey: ["device-config", id] });
  const configDone = (msg: string) => () => {
    invalidateConfig();
    toast.success(msg);
  };
  const saveCloud = useMutation({
    mutationFn: (v: CloudConfigInput) => api.saveDeviceCloudConfig(id, v),
    onSuccess: configDone("Cloud gallery override saved for this booth"),
    onError,
  });
  const clearCloud = useMutation({
    mutationFn: () => api.clearDeviceCloudConfig(id),
    onSuccess: configDone("Cloud override removed; booth uses the organization config"),
    onError,
  });
  const saveAi = useMutation({
    mutationFn: (v: AiConfigInput) => api.saveDeviceAiConfig(id, v),
    onSuccess: configDone("AI override saved for this booth"),
    onError,
  });
  const clearAi = useMutation({
    mutationFn: () => api.clearDeviceAiConfig(id),
    onSuccess: configDone("AI override removed; booth uses the organization config"),
    onError,
  });
  const generateSyncKey = useMutation({
    mutationFn: () => api.generateDeviceManualSyncKey(id),
    onSuccess: (data) => {
      invalidateConfig();
      setIssuedKey(data);
      toast.success("License key generated — copy it now; it is shown once.");
    },
    onError,
  });

  const cloudOrAiReady = !!(config?.cloud.configured || config?.ai.configured);

  const replaceMutation = useMutation({
    mutationFn: () => api.replaceDevice(id, { newCode: replaceCode }),
    onSuccess: (d) => {
      invalidate();
      toast.success("Device replaced");
      navigate({ to: "/admin/devices/$id", params: { id: d.id } });
    },
    onError: (err: { message?: string }) => toast.error(err.message ?? "Replace failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteDevice(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["devices"] });
      toast.success("Device revoked");
      navigate({ to: "/admin/devices" });
    },
  });

  const orgName = device?.organizationName ?? orgs?.find((o) => o.id === device?.organizationId)?.name;
  const displayName = nameDraft ?? device?.name ?? "";
  const emailDraft = linkedEmail ?? device?.linkedEmail ?? "";
  const emailValid = emailDraft === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDraft.trim());

  return (
    <DashboardLayout variant="admin" nav={adminNav} title={device?.name ?? "Device"} breadcrumb="Device detail">
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/admin/devices">← Devices</Link>
      </Button>

      <LoadingFade loading={isLoading && !device}>
        {device && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-2xl p-5">
            <div className="flex flex-wrap gap-2">
              <ConnectivityBadge status={deviceConnectivity(device.lastOnlineAt)} lastOnlineAt={device.lastOnlineAt} />
              <LockBadge locked={device.locked} />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Device ID" value={device.id} />
              <Row label="License" value={device.licenseStatus} />
              <Row label="Last online" value={format(parseISO(device.lastOnlineAt), "d MMM yyyy HH:mm")} />
              <Row label="AI photos" value={String(device.aiPhotosGenerated)} />
              {device.appVersion && <Row label="App version" value={device.appVersion} />}
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Subscription lock prevents new guest sessions but allows event prep. Feature entitlements control what
              operators may enable in Session Modes. Booths apply changes within about 60 seconds, or right away from
              App settings → Licence → Check now.
            </p>

            <div className="mt-6 space-y-5 border-t border-border pt-5">
              <div>
                <label className="label">Device label</label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={displayName}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="bg-background/60"
                    placeholder="Booth C · Mid Valley"
                  />
                  <Button
                    variant="secondary"
                    disabled={
                      !displayName.trim() ||
                      displayName.trim() === device.name ||
                      updateMutation.isPending
                    }
                    onClick={() => {
                      updateMutation.mutate({ name: displayName.trim() });
                      setNameDraft(null);
                    }}
                  >
                    Save label
                  </Button>
                </div>
              </div>

              <div>
                <label className="label">Organization</label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Which customer or workspace owns this booth. Org cloud and AI defaults apply when there is no device override.
                </p>
                <Select
                  value={device.organizationId || "__none__"}
                  onValueChange={(v) =>
                    updateMutation.mutate({ organizationId: v === "__none__" ? null : v })
                  }
                >
                  <SelectTrigger className="mt-2 bg-background/60">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Unassigned</SelectItem>
                    {(orgs ?? []).map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
              <label className="label">Linked account email</label>
              <p className="mt-1 text-xs text-muted-foreground">
                The subscriber's sign-in email. They will see this machine in their dashboard, and it moves to their
                organization if they have one.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Input
                  type="email"
                  placeholder="owner@studio.com"
                  value={emailDraft}
                  onChange={(e) => setLinkedEmail(e.target.value)}
                  className="bg-background/60"
                />
                <Button
                  variant="secondary"
                  disabled={!emailValid || emailDraft.trim().toLowerCase() === (device.linkedEmail ?? "") || updateMutation.isPending}
                  onClick={() => updateMutation.mutate({ linkedEmail: emailDraft.trim() || null })}
                >
                  {emailDraft.trim() ? "Save link" : "Remove link"}
                </Button>
              </div>
              {!emailValid && <p className="mt-1 text-xs text-destructive">Enter a valid email</p>}
              </div>
            </div>
          </section>

          <section className="glass space-y-4 rounded-2xl p-5">
            <h2 className="text-sm font-semibold">Controls</h2>
            <ToggleRow
              label="Subscription lock"
              description="Lock device (mock enforcement)"
              checked={device.locked}
              onCheckedChange={(locked) => updateMutation.mutate({ locked })}
            />
            <FeatureToggle
              label="Allow Photo"
              checked={device.features.photo}
              onCheckedChange={(photo) => updateMutation.mutate({ features: { ...device.features, photo } })}
            />
            <FeatureToggle
              label="Allow Video"
              checked={device.features.video}
              onCheckedChange={(video) => updateMutation.mutate({ features: { ...device.features, video } })}
            />
            <FeatureToggle
              label="Allow Lenticular"
              checked={device.features.lenticular}
              onCheckedChange={(lenticular) => updateMutation.mutate({ features: { ...device.features, lenticular } })}
            />
            <FeatureToggle
              label="Allow AI Photobooth"
              checked={device.features.aiPhotobooth}
              onCheckedChange={(aiPhotobooth) =>
                updateMutation.mutate({ features: { ...device.features, aiPhotobooth } })
              }
            />
            <ToggleRow
              label="Controller device"
              description="Can assign which events appear on other booths in the same org (same cloud bucket only). Unassigned events stay visible to every booth."
              checked={!!device.isController}
              onCheckedChange={(isController) => updateMutation.mutate({ isController })}
            />
            <ToggleRow
              label="Compression mode"
              description="Always compress camera JPGs before cloud upload. Hides compression toggles in the booth app and event kiosk settings; operators cannot turn this off."
              checked={!!device.forceCompressionMode}
              onCheckedChange={(forceCompressionMode) => updateMutation.mutate({ forceCompressionMode })}
            />
            <ToggleRow
              label="Use public link for guest QR"
              description="Guest gallery QR and share links use the booth R2 public domain. Hides this toggle in the booth app and subscriber dashboard; operators cannot turn this off."
              checked={!!device.forceGalleryR2PublicLinks}
              onCheckedChange={(forceGalleryR2PublicLinks) => updateMutation.mutate({ forceGalleryR2PublicLinks })}
            />
            <ToggleRow
              label="Manage cloud auto-delete"
              description="When on, auto-delete settings are set here and hidden in the booth App settings. Applies on the booth's next heartbeat or Check now."
              checked={!!device.manageCloudAutoDelete}
              onCheckedChange={(manageCloudAutoDelete) => updateMutation.mutate({ manageCloudAutoDelete })}
            />
            {!!device.manageCloudAutoDelete && (
              <div className="ml-1 space-y-3 rounded-xl border border-border/60 bg-background/30 p-4">
                <ToggleRow
                  label="Auto delete from cloud"
                  description="Remove event galleries from R2 after the set number of days. Local events are kept."
                  checked={!!device.cloudAutoDeleteEnabled}
                  onCheckedChange={(cloudAutoDeleteEnabled) => updateMutation.mutate({ cloudAutoDeleteEnabled })}
                />
                {device.cloudAutoDeleteEnabled && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">Days until cloud gallery is removed</p>
                      <p className="text-xs text-muted-foreground">1–3650 days</p>
                    </div>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      className="w-28 bg-background/60"
                      defaultValue={device.cloudAutoDeleteAfterDays ?? 30}
                      key={`auto-delete-days-${device.cloudAutoDeleteAfterDays}-${device.id}`}
                      onBlur={(e) => {
                        const raw = Number(e.target.value);
                        const days = Number.isFinite(raw) ? Math.max(1, Math.min(3650, Math.round(raw))) : 30;
                        if (days !== device.cloudAutoDeleteAfterDays) {
                          updateMutation.mutate({ cloudAutoDeleteAfterDays: days });
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                {device.featuresInherited
                  ? "Using the organization's default entitlements."
                  : "Set for this device (overrides the organization defaults)."}
              </span>
              {!device.featuresInherited && (
                <Button variant="ghost" size="sm" onClick={() => updateMutation.mutate({ features: null })}>
                  Use organization defaults
                </Button>
              )}
            </div>
          </section>

          <section className="glass rounded-2xl p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Cloud & AI for this booth</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Save here (or use organization defaults). Paired booths online pull these settings automatically within a few minutes. Generate a manual sync
              license key only when a booth cannot reach the cloud or sync failed—operators enter it under App settings → Manual sync.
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
                  clearLabel="Remove override"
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
                  clearLabel="Remove override"
                />
              </div>
            </div>

            <div className="mt-8 border-t border-border pt-6">
              <h3 className="text-sm font-medium">Manual sync license key (fallback)</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Not required for normal operation. Generate only if automatic sync did not reach the booth. Each new key replaces any unused key; redeeming
                on the booth consumes it.
              </p>
              {config?.manualSyncKey?.keyRedeemedAt && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Last key redeemed {format(parseISO(config.manualSyncKey.keyRedeemedAt), "d MMM yyyy HH:mm")}.
                </p>
              )}
              {config?.manualSyncKey?.hasPendingKey && config.manualSyncKey.keyCreatedAt && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                  A key is waiting for this booth (created {format(parseISO(config.manualSyncKey.keyCreatedAt), "d MMM HH:mm")}). Generate again only if you
                  lost the code.
                </p>
              )}
              <Button
                className="mt-4"
                variant="secondary"
                disabled={!cloudOrAiReady || generateSyncKey.isPending}
                onClick={() => generateSyncKey.mutate()}
              >
                {generateSyncKey.isPending ? "Generating…" : "Generate license key"}
              </Button>
              {!cloudOrAiReady && (
                <p className="mt-2 text-xs text-muted-foreground">Save at least one of cloud gallery or Workers AI above (or assign an organization that has them).</p>
              )}
              {issuedKey && (
                <div className="mt-4 rounded-xl border border-border bg-background/60 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Copy now — this key is not shown again</p>
                  <p className="mt-2 font-mono text-lg tracking-wider">{issuedKey.licenseKey}</p>
                  <Button
                    className="mt-3"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard.writeText(issuedKey.licenseKey);
                      toast.success("Copied");
                    }}
                  >
                    Copy license key
                  </Button>
                </div>
              )}
            </div>
          </section>

          <section className="glass rounded-2xl p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Recent activity</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {device.recentActivity.map((a, i) => (
                <li key={i} className="flex justify-between border-b border-border/50 pb-2">
                  <span>{a.message}</span>
                  <span className="text-xs text-muted-foreground">{format(parseISO(a.at), "d MMM HH:mm")}</span>
                </li>
              ))}
              {!device.recentActivity.length && <p className="text-muted-foreground">No activity logged.</p>}
            </ul>
          </section>

          <section className="glass rounded-2xl p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold">Replace device</h2>
            <p className="mt-1 text-xs text-muted-foreground">Requires a valid six-digit pairing code and revokes this device.</p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="New 6-digit code"
                maxLength={6}
                value={replaceCode}
                onChange={(e) => setReplaceCode(e.target.value.replace(/\D/g, ""))}
                className="max-w-xs bg-background/60"
              />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="secondary" disabled={replaceCode.length !== 6}>
                    Replace device
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="border-border bg-deep">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Replace this device?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The booth showing the new code takes over this licence, name, linked email, lock state,
                      entitlements and overrides. This booth's token stops working immediately.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => replaceMutation.mutate()}>Confirm replace</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            <div className="mt-8 border-t border-border pt-6">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete / revoke device</Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="border-border bg-deep">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Revoke device license?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the device from active licensing. The organization and other devices are not affected.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => deleteMutation.mutate()}>Revoke</AlertDialogAction>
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
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/40 px-3 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function FeatureToggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return <ToggleRow label={label} checked={checked} onCheckedChange={onCheckedChange} />;
}
