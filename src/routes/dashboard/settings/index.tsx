import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Sparkles, Trash2 } from "lucide-react";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { GalleryShareLinksForm } from "@/components/admin/GalleryShareLinksForm";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { subscriberNav } from "@/components/dashboard/dashboard-nav";
import { useAuth } from "@/contexts/auth-context";
import { useOrganizationId } from "@/hooks/use-org-id";
import { api } from "@/lib/api/client";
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
import { resetOnboarding } from "@/hooks/use-onboarding";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/settings/")({
  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();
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

  const onConfigError = (err: { message?: string }) => toast.error(err.message ?? "Save failed");

  const saveCloud = useMutation({
    mutationFn: (values: CloudConfigInput) => api.saveCloudConfig(orgId, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cloud", orgId] });
      toast.success("R2 saved for your organization. Linked booths use these keys on their next check-in.");
    },
    onError: onConfigError,
  });

  const saveGalleryLinks = useMutation({
    mutationFn: (values: { galleryShareWebsiteUrl: string; galleryShareWhatsappUrl: string }) =>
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

  const exportMutation = useMutation({
    mutationFn: () => api.exportSubscriberData(orgId),
    onSuccess: (bundle) => {
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `majaa-export-${orgId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    },
  });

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
          <h2 className="text-sm font-semibold">Guest session page links</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Optional buttons next to the event title when guests open a session QR — website and WhatsApp. Leave blank to hide.
          </p>
          <div className="mt-4 max-w-lg">
            <GalleryShareLinksForm
              key={`${org?.galleryShareWebsiteUrl ?? ""}|${org?.galleryShareWhatsappUrl ?? ""}`}
              websiteUrl={org?.galleryShareWebsiteUrl ?? ""}
              whatsappUrl={org?.galleryShareWhatsappUrl ?? ""}
              saving={saveGalleryLinks.isPending}
              onSave={(v) => saveGalleryLinks.mutateAsync(v)}
            />
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Organization cloud & AI (defaults)</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Every booth linked to {org?.name ?? "your organization"} uses these credentials automatically. MajaaBooth support
            sees the same configuration in the admin dashboard. To use different keys on one booth, open that machine and
            set an override there.
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-medium">R2 bucket (guest galleries)</h3>
              <CloudConfigForm current={cloud} saving={saveCloud.isPending} onSave={(v) => saveCloud.mutateAsync(v)} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">Workers AI</h3>
              <AiConfigForm current={ai} saving={saveAi.isPending} onSave={(v) => saveAi.mutateAsync(v)} />
            </div>
          </div>
        </section>

        <section className="glass rounded-2xl p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Data & account</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Export includes organization profile, authorized devices, and cloud configuration status (never secrets).
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {user && (
              <Button
                variant="outline"
                onClick={() => {
                  resetOnboarding(user.id);
                  toast.message("Product tour will open on the overview.");
                  navigate({ to: "/dashboard" });
                }}
              >
                <Sparkles className="mr-2 h-4 w-4" /> Replay product tour
              </Button>
            )}
            <Button variant="secondary" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
              <Download className="mr-2 h-4 w-4" /> Export JSON
            </Button>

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
                    This mock UI cannot perform legally compliant deletion. In production, a secure backend workflow must
                    verify identity, revoke devices, and purge tenant data. Confirming here only signs you out locally.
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
