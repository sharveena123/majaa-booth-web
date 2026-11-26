import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { GalleryShareLinksForm } from "@/components/admin/GalleryShareLinksForm";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { adminNav } from "@/components/dashboard/dashboard-nav";
import { api } from "@/lib/api/client";
import type { AiConfigInput, CloudConfigInput, FeatureEntitlements, Organization, SubscriptionStatus } from "@/lib/api/types";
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
import { NumberInput } from "@/components/ui/number-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingFade } from "@/components/ui/LoadingFade";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

const FEATURE_LABELS: Record<keyof FeatureEntitlements, string> = {
  photo: "Photo",
  video: "Video",
  lenticular: "Lenticular",
  aiPhotobooth: "AI photobooth",
};

export const Route = createFileRoute("/admin/organizations/$id")({
  component: OrganizationDetailPage,
});

function OrganizationDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: org, isLoading } = useQuery({
    queryKey: ["organization", id],
    queryFn: () => api.getOrganization(id),
  });

  const { data: devices } = useQuery({
    queryKey: ["devices"],
    queryFn: () => api.listDevices(),
  });

  const { data: cloud } = useQuery({
    queryKey: ["cloud", id],
    queryFn: () => api.getCloudConfig(id),
  });

  const { data: ai } = useQuery({
    queryKey: ["ai-config", id],
    queryFn: () => api.getAiConfig(id),
  });

  const updateMutation = useMutation({
    mutationFn: (patch: Partial<Organization>) => api.updateOrganization(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organization", id] });
      qc.invalidateQueries({ queryKey: ["organizations"] });
      qc.invalidateQueries({ queryKey: ["devices"] });
      toast.success("Organization updated. Booths apply it at their next check-in.");
    },
    onError: (err: { message?: string }) => toast.error(err.message ?? "Update failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteOrganization(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
      qc.invalidateQueries({ queryKey: ["devices"] });
      toast.success("Organization deleted");
      navigate({ to: "/admin/organizations" });
    },
    onError: (err: { message?: string }) => toast.error(err.message ?? "Delete failed"),
  });

  const onConfigError = (err: { message?: string }) => toast.error(err.message ?? "Save failed");

  const saveCloud = useMutation({
    mutationFn: (values: CloudConfigInput) => api.saveCloudConfig(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cloud", id] });
      toast.success("Cloud gallery saved for this organization. Linked booths use it unless they have a device override.");
    },
    onError: onConfigError,
  });

  const saveAi = useMutation({
    mutationFn: (values: AiConfigInput) => api.saveAiConfig(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-config", id] });
      toast.success("AI config saved for this organization. Linked booths use it unless they have a device override.");
    },
    onError: onConfigError,
  });

  const locksBooths = !!org && (org.accountLocked || org.subscriptionStatus === "past_due" || org.subscriptionStatus === "cancelled");

  const assigned = (devices ?? []).filter((d) => d.organizationId === id);

  if (!isLoading && !org) {
    return (
      <DashboardLayout variant="admin" nav={adminNav} title="Not found" breadcrumb="">
        <p className="text-destructive">Organization not found.</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout variant="admin" nav={adminNav} title={org?.name ?? "Organization"} breadcrumb="Organization detail">
      <LoadingFade loading={isLoading && !org}>
      {!org ? null : (
      <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/organizations">← Organizations</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">Details</h2>
          <div className="mt-4 space-y-3">
            <Field label="Organization name">
              <Input
                key={org.name}
                defaultValue={org.name}
                className="bg-background/60"
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (name && name !== org.name) updateMutation.mutate({ name });
                }}
              />
            </Field>
            <Field label="Contact email">
              <Input
                defaultValue={org.contactEmail}
                className="bg-background/60"
                onBlur={(e) => updateMutation.mutate({ contactEmail: e.target.value })}
              />
            </Field>
            <p className="text-xs text-muted-foreground">Created {format(parseISO(org.createdAt), "d MMM yyyy")}</p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="danger" size="sm" className="mt-2">
                  Delete organization
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-deep">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {org.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes the organization and org-level cloud/AI settings. Booths linked to this org
                    become unassigned but keep working until you link them elsewhere. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => deleteMutation.mutate()}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">Subscription & access</h2>
          <div className="mt-4 space-y-3">
            <Field label="Status">
              <Select
                defaultValue={org.subscriptionStatus}
                onValueChange={(v) => updateMutation.mutate({ subscriptionStatus: v as SubscriptionStatus })}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trialing">Trialing</SelectItem>
                  <SelectItem value="past_due">Past due</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Machine allowance">
              <NumberInput
                integer
                min={0}
                value={org.machineAllowance}
                className="bg-background/60"
                onChange={(n) => {
                  if (n !== org.machineAllowance) updateMutation.mutate({ machineAllowance: n });
                }}
              />
            </Field>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/40 px-3 py-3">
              <div>
                <p className="text-sm font-medium">Account lock</p>
                <p className="text-xs text-muted-foreground">
                  Locks every booth in this organization. Past due and cancelled statuses also lock.
                </p>
              </div>
              <Switch checked={!!org.accountLocked} onCheckedChange={(accountLocked) => updateMutation.mutate({ accountLocked })} />
            </div>
            {locksBooths && (
              <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                All booths in this organization are currently locked.
              </p>
            )}
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Guest session page </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Optional header , website and WhatsApp buttons on guest session share pages.
          </p>
          <div className="mt-4 max-w-lg">
            <GalleryShareLinksForm
              key={`${org.galleryMarqueeHeaderText ?? ""}|${org.galleryShareWebsiteUrl ?? ""}|${org.galleryShareWhatsappUrl ?? ""}`}
              websiteUrl={org.galleryShareWebsiteUrl ?? ""}
              whatsappUrl={org.galleryShareWhatsappUrl ?? ""}
              marqueeHeaderText={org.galleryMarqueeHeaderText ?? ""}
              saving={updateMutation.isPending}
              onSave={async (v) => {
                await updateMutation.mutateAsync(v);
              }}
            />
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Organization cloud & AI (defaults)</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Every booth linked to this organization uses these credentials on check-in. Set per-device overrides on a
            device&apos;s page only when a booth needs different keys; clear the override to fall back here.
          </p>
          <p className="mt-2 text-sm">
            Cloud gallery:{" "}
            {cloud?.configured ? (
              <span className="font-semibold text-primary-glow">Configured</span>
            ) : (
              <span className="text-muted-foreground">Not configured</span>
            )}
            {cloud?.publicGalleryDomain && (
              <span className="ml-2 text-xs text-muted-foreground">· {cloud.publicGalleryDomain}</span>
            )}
            {" · "}
            AI:{" "}
            {ai?.configured ? (
              <span className="font-semibold text-primary-glow">Configured</span>
            ) : (
              <span className="text-muted-foreground">Not configured</span>
            )}
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-medium">Cloud bucket (guest galleries)</h3>
              <CloudConfigForm current={cloud} saving={saveCloud.isPending} onSave={(v) => saveCloud.mutateAsync(v)} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">Workers AI</h3>
              <AiConfigForm current={ai} saving={saveAi.isPending} onSave={(v) => saveAi.mutateAsync(v)} />
            </div>
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">Default feature entitlements</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Used by booths without their own entitlement setting. Change one booth on its device page.
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {(Object.keys(FEATURE_LABELS) as (keyof FeatureEntitlements)[]).map((k) => (
              <li key={k} className="flex items-center justify-between">
                {FEATURE_LABELS[k]}
                <Switch
                  checked={org.featureEntitlements[k]}
                  onCheckedChange={(v) => updateMutation.mutate({ featureEntitlements: { ...org.featureEntitlements, [k]: v } })}
                />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Total AI photos (assigned devices):{" "}
            <strong className="text-foreground">{assigned.reduce((s, d) => s + d.aiPhotosGenerated, 0)}</strong>
          </p>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">Assigned devices ({assigned.length})</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {assigned.map((d) => (
              <li key={d.id} className="flex justify-between rounded-xl border border-border bg-background/40 px-3 py-2">
                <Link to="/admin/devices/$id" params={{ id: d.id }} className="font-medium hover:text-primary-glow">
                  {d.name}
                </Link>
                <span className="text-xs text-muted-foreground">{d.aiPhotosGenerated} AI photos</span>
              </li>
            ))}
            {!assigned.length && <p className="text-muted-foreground">No devices linked yet.</p>}
          </ul>
        </section>
      </div>
      </>
      )}
      </LoadingFade>
    </DashboardLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}
