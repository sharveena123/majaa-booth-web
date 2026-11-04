import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, Shield, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { adminNav } from "@/components/dashboard/dashboard-nav";
import { api } from "@/lib/api/client";
import type { PlatformUserSearchHit } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/team")({
  component: AdminTeamPage,
});

function AdminTeamPage() {
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query.trim()), 350);
    return () => window.clearTimeout(t);
  }, [query]);

  const { data: roster, isLoading: rosterLoading } = useQuery({
    queryKey: ["admin-superadmins"],
    queryFn: () => api.listSuperadmins(),
  });

  const { data: search, isFetching: searchLoading } = useQuery({
    queryKey: ["admin-user-search", debounced],
    queryFn: () => api.searchPlatformUsers(debounced),
    enabled: debounced.length >= 2,
  });

  const grant = useMutation({
    mutationFn: (user: PlatformUserSearchHit) =>
      api.grantSuperadmin({ email: user.email, firebaseUid: user.firebaseUid }),
    onSuccess: () => {
      toast.success("Superadmin access granted");
      void qc.invalidateQueries({ queryKey: ["admin-superadmins"] });
    },
    onError: (e: { message?: string }) => toast.error(e.message ?? "Could not grant access"),
  });

  const revoke = useMutation({
    mutationFn: (grantId: string) => api.revokeSuperadmin(grantId),
    onSuccess: () => {
      toast.success("Superadmin access removed");
      void qc.invalidateQueries({ queryKey: ["admin-superadmins"] });
    },
    onError: (e: { message?: string }) => toast.error(e.message ?? "Could not revoke access"),
  });

  const grantedEmails = new Set(roster?.granted.map((g) => g.email.toLowerCase()) ?? []);
  const bootstrapEmails = new Set(roster?.bootstrap.map((b) => b.email.toLowerCase()) ?? []);

  return (
    <DashboardLayout variant="admin" nav={adminNav} title="Superadmin team" breadcrumb="Access control">
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Search people who have signed in to MajaaBooth (or appear on an organization). Grant superadmin to open the admin console
        and control API. Users must sign in with a verified email before access applies.
      </p>

      <div className="mb-8 rounded-2xl border border-border bg-background/40 p-5">
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <Search className="h-4 w-4" /> Find user
        </label>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by email or name (min. 2 characters)"
          className="max-w-md"
        />
        {debounced.length >= 2 && (
          <div className="mt-4 space-y-2">
            {searchLoading ? (
              <Skeleton className="h-12 w-full max-w-lg" />
            ) : search?.users.length ? (
              search.users.map((u) => {
                const already = grantedEmails.has(u.email.toLowerCase()) || bootstrapEmails.has(u.email.toLowerCase());
                return (
                  <div
                    key={u.firebaseUid}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-foreground">{u.displayName ?? u.email.split("@")[0]}</p>
                      <p className="text-sm text-muted-foreground">{u.email}</p>
                    </div>
                    <Button
                      size="sm"
                      disabled={already || grant.isPending}
                      onClick={() => grant.mutate(u)}
                      icon={grant.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                    >
                      {already ? "Already superadmin" : "Grant superadmin"}
                    </Button>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-muted-foreground">No users match. They need to sign in at least once, or be invited on an organization.</p>
            )}
          </div>
        )}
      </div>

      <h2 className="mb-3 text-lg font-semibold text-foreground">Current superadmins</h2>
      {rosterLoading ? (
        <Skeleton className="h-32 w-full max-w-2xl rounded-2xl" />
      ) : (
        <div className="max-w-2xl space-y-2">
          {roster?.bootstrap.map((b) => (
            <div key={`boot-${b.email}`} className="flex items-center justify-between rounded-xl border border-border/60 px-4 py-3">
              <div>
                <p className="font-medium">{b.email}</p>
                <p className="text-xs text-muted-foreground">Config allowlist (wrangler / env) — cannot revoke here</p>
              </div>
              <Shield className="h-5 w-5 text-primary" />
            </div>
          ))}
          {roster?.granted.map((g) => (
            <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 px-4 py-3">
              <div>
                <p className="font-medium">{g.email}</p>
                <p className="text-xs text-muted-foreground">
                  Granted {new Date(g.grantedAt).toLocaleString()}
                  {!g.firebaseUid && " · pending first sign-in"}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(g.id)}
                icon={<Trash2 className="h-4 w-4" />}
              >
                Revoke
              </Button>
            </div>
          ))}
          {!roster?.granted.length && !roster?.bootstrap.length && (
            <p className="text-sm text-muted-foreground">No superadmins configured yet.</p>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
