import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { GalleryShareLinksForm } from "@/components/admin/GalleryShareLinksForm";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { subscriberNav } from "@/components/dashboard/dashboard-nav";
import { useAuth } from "@/contexts/auth-context";
import { useOrganizationId } from "@/hooks/use-org-id";
import { api } from "@/lib/api/client";
import type { AiConfigInput, CloudConfigInput, Organization } from "@/lib/api/types";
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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/settings/")({
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { user, logout } = useAuth();
  const orgId = useOrganizationId();

  const { data: org } = useQuery({
    queryKey: ["organization", orgId],
    queryFn: () => api.getOrganization(orgId),
    enabled: !!orgId,
  });

  const { data: cloud } = useQuery({
    queryKey: ["cloud", orgId],
    queryFn: () => api.getCloudConfig(orgId),
    enabled: !!orgId,
  });

  const { data: ai } = useQuery({
    queryKey: ["ai-config", orgId],
    queryFn: () => api.getAiConfig(orgId),
    enabled: !!orgId,
  });

  const { data: machines } = useQuery({
    queryKey: ["devices", orgId],
    queryFn: () => api.listDevicesForOrg(orgId),
    enabled: !!orgId,
  });

  const guestPublicLinksForcedByMajaa = !!machines?.some((m) => m.forceGalleryR2PublicLinks);

  const onConfigError = (err: { message?: string }) => toast.error(err.message ?? "Save failed");

  const saveCloud = useMutation({
    mutationFn: (values: CloudConfigInput) => api.saveCloudConfig(orgId, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cloud", orgId] });
      toast.success("Cloud gallery saved for your organization. Linked booths use these keys on their next check-in.");
    },
    onError: onConfigError,
  });

  const saveGalleryLinks = useMutation({
    mutationFn: (values: {
      galleryShareWebsiteUrl: string;
      galleryShareWhatsappUrl: string;
      galleryMarqueeHeaderText: string;
    }) =>
      api.patchOrganizationProfile(orgId, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organization", orgId] });
      toast.success("Guest gallery links saved. Booths pick this up on check-in and refresh hub.json on the next upload.");
    },
    onError: onConfigError,
  });

  const saveAi = useMutation({
    mutationFn: (values: AiConfigInput) => api.saveAiConfig(orgId, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-config", orgId] });
      toast.success("AI config saved for your organization. Linked booths use it on their next check-in.");
    },
    onError: onConfigError,
  });

  const saveGuestPublicLinks = useMutation({
    mutationFn: (galleryUseR2PublicLinks: boolean) => {
      if (!orgId) return Promise.reject({ message: "Organization not loaded yet" });
      return api.patchOrganizationProfile(orgId, { galleryUseR2PublicLinks });
    },
    onMutate: async (galleryUseR2PublicLinks) => {
      await qc.cancelQueries({ queryKey: ["organization", orgId] });
      const prev = qc.getQueryData<Organization>(["organization", orgId]);
      if (prev) {
        qc.setQueryData<Organization>(["organization", orgId], { ...prev, galleryUseR2PublicLinks });
      }
      return { prev };
    },
    onSuccess: (updated) => {
      qc.setQueryData(["organization", orgId], updated);
      toast.success(
        updated.galleryUseR2PublicLinks
          ? "Guest QR uses your R2 public domain. Booths pick this up on the next heartbeat or Check now."
          : "Guest QR uses majaabooth.my (R2 fallback when needed). Booths pick this up on the next heartbeat or Check now.",
      );
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["organization", orgId], ctx.prev);
      onConfigError(err as { message?: string });
    },
  });

  const r2PublicLinksOn = org?.galleryUseR2PublicLinks === true;
  const cloudReady = !!cloud?.configured;
  const r2ToggleDisabled =
    saveGuestPublicLinks.isPending || !orgId || (!cloudReady && !r2PublicLinksOn);

  return (
    <DashboardLayout variant="subscriber" nav={subscriberNav} title="Settings" breadcrumb="Account & organization">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">User profile</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Name" value={user?.name ?? "—"} />
            <Row label="Email" value={user?.email ?? "—"} />
            <Row label="Role" value={user?.role ?? "—"} />
            {user?.isGuest && <Row label="Session" value="Guest (mock)" />}
          </dl>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold">Organization</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Name" value={org?.name ?? "—"} />
            <Row label="Contact" value={org?.contactEmail ?? "—"} />
            <Row label="Machine allowance" value={org ? String(org.machineAllowance) : "—"} />
            <Row label="Status" value={org?.subscriptionStatus ?? "—"} />
          </dl>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Guest session page</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Header, Website, and WhatsApp on guest gallery pages. Leave each field blank to hide it.
          </p>
          <div className="mt-4 max-w-lg">
            <GalleryShareLinksForm
              key={`${org?.galleryMarqueeHeaderText ?? ""}|${org?.galleryShareWebsiteUrl ?? ""}|${org?.galleryShareWhatsappUrl ?? ""}`}
              websiteUrl={org?.galleryShareWebsiteUrl ?? ""}
              whatsappUrl={org?.galleryShareWhatsappUrl ?? ""}
              marqueeHeaderText={org?.galleryMarqueeHeaderText ?? ""}
              saving={saveGalleryLinks.isPending}
              onSave={async (v) => {
                await saveGalleryLinks.mutateAsync(v);
              }}
            />
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Guest gallery links</h2>
          {guestPublicLinksForcedByMajaa ? (
            <p className="mt-4 max-w-3xl rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary-glow">
              Guest gallery QR and share links use your R2 public URL — enforced by Majaa for your booth(s). Operators cannot change this in the booth app.
            </p>
          ) : (
            <div className="mt-4 flex max-w-3xl items-center justify-between gap-4 rounded-xl border border-border bg-background/40 px-4 py-3">
              <div>
                <p className="text-sm font-medium">Use public link for guest QR</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Event and session links use your bucket public domain (set public gallery domain under Cloud bucket). Falls back to majaabooth.my if R2 is unreachable.
                </p>
                {!cloudReady && (
                  <p className="mt-2 text-xs text-amber-200/90">
                    Save organization cloud bucket below before turning this on. You can still turn it off if it was enabled earlier.
                  </p>
                )}
              </div>
              <Switch
                checked={r2PublicLinksOn}
                disabled={r2ToggleDisabled}
                onCheckedChange={(on) => {
                  if (on && !cloudReady) {
                    toast.error("Save organization cloud bucket first (including public gallery domain).");
                    return;
                  }
                  saveGuestPublicLinks.mutate(on);
                }}
              />
            </div>
          )}
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Organization cloud & AI (defaults)</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Every booth linked to {org?.name ?? "your organization"} uses these credentials automatically. To use different keys on one booth, open that machine and
            set an override there.
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-medium">Cloud bucket (guest galleries)</h3>
              <CloudConfigForm
                current={cloud}
                saving={saveCloud.isPending}
                onSave={(v) => saveCloud.mutateAsync(v)}
              />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">Workers AI</h3>
              <AiConfigForm current={ai} saving={saveAi.isPending} onSave={(v) => saveAi.mutateAsync(v)} />
            </div>
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Data & account</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-deep">
                <AlertDialogHeader>
                  <AlertDialogTitle>Request account deletion</AlertDialogTitle>
                  <AlertDialogDescription>
                    Account deletion is handled by Majaa support. Continuing will sign you out of this dashboard.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      toast.message("Signed out — contact support for account deletion.");
                      void logout();
                    }}
                  >
                    I understand — sign out
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>
      </div>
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
