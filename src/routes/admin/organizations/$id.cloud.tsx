import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AiConfigForm, CloudConfigForm } from "@/components/admin/CredentialForms";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { adminNav } from "@/components/dashboard/dashboard-nav";
import { api } from "@/lib/api/client";
import type { AiConfigInput, CloudConfigInput } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/organizations/$id/cloud")({
  component: CloudConfigPage,
});

function CloudConfigPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const { data: org } = useQuery({
    queryKey: ["organization", id],
    queryFn: () => api.getOrganization(id),
  });

  const { data: cloud } = useQuery({
    queryKey: ["cloud", id],
    queryFn: () => api.getCloudConfig(id),
  });

  const { data: ai } = useQuery({
    queryKey: ["ai-config", id],
    queryFn: () => api.getAiConfig(id),
  });

  const onError = (err: { message?: string }) => toast.error(err.message ?? "Save failed");

  const saveCloud = useMutation({
    mutationFn: (values: CloudConfigInput) => api.saveCloudConfig(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cloud", id] });
      toast.success("R2 configuration saved. Booths pick it up on their next check-in.");
    },
    onError,
  });

  const saveAi = useMutation({
    mutationFn: (values: AiConfigInput) => api.saveAiConfig(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-config", id] });
      toast.success("AI configuration saved. Booths pick it up on their next check-in.");
    },
    onError,
  });

  return (
    <DashboardLayout variant="admin" nav={adminNav} title="Cloud & AI configuration" breadcrumb={org?.name ?? id}>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/admin/organizations/$id" params={{ id }}>
          ← Organization
        </Link>
      </Button>

      <p className="mb-6 max-w-3xl text-sm text-muted-foreground">
        Organization defaults for every booth in {org?.name ?? "this organization"}. A booth with its own override (set on
        its device page) uses that instead. Secrets are encrypted on the server and never shown again after saving.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-2xl p-5">
          <h2 className="mb-4 text-sm font-semibold">R2 bucket (guest galleries)</h2>
          <CloudConfigForm current={cloud} saving={saveCloud.isPending} onSave={(v) => saveCloud.mutateAsync(v)} />
        </section>
        <section className="glass rounded-2xl p-5">
          <h2 className="mb-4 text-sm font-semibold">Workers AI (AI photobooth & lenticular AI)</h2>
          <AiConfigForm current={ai} saving={saveAi.isPending} onSave={(v) => saveAi.mutateAsync(v)} />
        </section>
      </div>
    </DashboardLayout>
  );
}
