import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { adminNav } from "@/components/dashboard/dashboard-nav";
import { api, isMockApi } from "@/lib/api/client";
import { MOCK_PAIRING_CODES } from "@/lib/api/mock-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter exactly six digits"),
});

type FormValues = z.infer<typeof schema>;

export const Route = createFileRoute("/admin/devices/link")({
  component: LinkDevicePage,
});

function LinkDevicePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  });

  const claimMutation = useMutation({
    mutationFn: (values: FormValues) => api.claimDevice({ code: values.code }),
    onSuccess: (device) => {
      qc.invalidateQueries({ queryKey: ["devices"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`Device linked: ${device.name}`);
      navigate({ to: "/admin/devices/$id", params: { id: device.id } });
    },
    onError: (err: { message?: string }) => toast.error(err.message ?? "Could not link device"),
  });

  const codeError = form.formState.errors.code?.message;

  return (
    <DashboardLayout variant="admin" nav={adminNav} title="Link device" breadcrumb="Activate a booth">
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/admin/devices">← Devices</Link>
      </Button>

      <div className="glass max-w-lg rounded-2xl p-5">
        <p className="text-sm text-muted-foreground">
          Enter the six-digit code from the booth&apos;s <strong>Activate Majaa Booth</strong> screen. The booth unlocks
          within a few seconds. Assign an organization, label, or subscriber email on the device page afterward.
          {isMockApi && (
            <>
              {" "}
              Demo codes: {Object.keys(MOCK_PAIRING_CODES).join(", ")}.
            </>
          )}
        </p>

        <form
          className="mt-6 space-y-4"
          onSubmit={form.handleSubmit(async (values) => {
            await claimMutation.mutateAsync(values);
          })}
        >
          <div>
            <label className="label">Pairing code</label>
            <Input
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              className="mt-2 bg-background/60 tracking-widest"
              {...form.register("code")}
            />
            {codeError && <p className="mt-1 text-xs text-destructive">{codeError}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={claimMutation.isPending}>
            Claim device
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
}
