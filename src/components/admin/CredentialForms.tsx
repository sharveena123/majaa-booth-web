import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AiConfigInput, AiConfigPublic, CloudConfigInput, CloudConfigPublic, ConfigSource } from "@/lib/api/types";

/** Cloud gallery bucket credentials. Secret fields may be left blank on update to keep what is stored. */
export function CloudConfigForm({
  current,
  source,
  saving,
  onSave,
  onClear,
  clearLabel = "Remove",
}: {
  current: CloudConfigPublic | undefined;
  source?: ConfigSource;
  saving: boolean;
  onSave: (values: CloudConfigInput) => Promise<unknown>;
  onClear?: (() => void) | undefined;
  clearLabel?: string;
}) {
  const configured = !!current?.configured;
  const inherited = configured && source === "organization";
  const deviceOverride = configured && source === "device";

  const schema = z.object({
    accountOrEndpoint: deviceOverride ? z.string() : z.string().trim().min(3, "Required"),
    bucketName: z.string().trim().min(1, "Required"),
    accessKeyId: deviceOverride ? z.string() : z.string().trim().min(1, "Required"),
    secretAccessKey: deviceOverride ? z.string() : z.string().trim().min(1, "Required"),
    publicGalleryDomain: z.string().trim().optional(),
  });
  const form = useForm<CloudConfigInput>({
    resolver: zodResolver(schema),
    defaultValues: { accountOrEndpoint: "", bucketName: "", accessKeyId: "", secretAccessKey: "", publicGalleryDomain: "" },
  });

  useEffect(() => {
    form.reset({
      accountOrEndpoint: "",
      bucketName: current?.bucketName ?? "",
      accessKeyId: "",
      secretAccessKey: "",
      publicGalleryDomain: current?.publicGalleryDomain ?? "",
    });
  }, [current?.bucketName, current?.publicGalleryDomain, current?.updatedAt, form]);

  const errors = form.formState.errors;
  const keep = deviceOverride ? "Leave blank to keep the saved value" : undefined;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit((values) => onSave(values))}>
      {inherited && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          <span className="font-semibold text-emerald-200">Linked to organization cloud gallery</span>
          <span className="mt-1 block text-xs font-normal text-emerald-100/80">
            Bucket <strong className="font-mono">{current?.bucketName}</strong>
            {current?.publicGalleryDomain ? (
              <>
                {" "}
                · Bucket fallback <strong className="font-mono">{current.publicGalleryDomain}</strong>
              </>
            ) : (
              <span className="mt-1 block text-xs font-normal text-emerald-100/70">Guest QRs use majaabooth.my</span>
            )}
            {current?.endpointHint && (
              <>
                {" "}
                · account <strong className="font-mono">{current.endpointHint}</strong>
              </>
            )}
            {current?.accessKeyHint && (
              <>
                {" "}
                · key {current.accessKeyHint}
              </>
            )}
          </span>
        </p>
      )}
      {deviceOverride && (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-glow">
          Configured on this machine ✓
          <span className="ml-2 font-normal text-muted-foreground">
            Bucket {current?.bucketName} · account {current?.endpointHint}
            {current?.accessKeyHint && ` · key ${current.accessKeyHint}`}
          </span>
        </p>
      )}
      <FormField
        label="Cloudflare account ID or storage endpoint"
        error={errors.accountOrEndpoint?.message}
        hint={inherited ? "Optional until you save a booth-only override" : keep}
      >
        <Input
          className="bg-background/60"
          placeholder={inherited ? current?.endpointHint ?? "Cloudflare account ID or S3 endpoint" : "Cloudflare account ID or S3 endpoint"}
          readOnly={false}
          {...form.register("accountOrEndpoint")}
        />
      </FormField>
      <FormField label="Bucket name" error={errors.bucketName?.message} hint={inherited ? "From your organization (read-only)" : undefined}>
        <Input className="bg-background/60" readOnly={inherited} {...form.register("bucketName")} />
      </FormField>
      <FormField label="Access key ID" error={errors.accessKeyId?.message} hint={inherited ? "Enter only to set a booth-only override" : keep}>
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("accessKeyId")} />
      </FormField>
      <FormField label="Secret access key" error={errors.secretAccessKey?.message} hint={inherited ? "Enter only to set a booth-only override" : keep}>
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("secretAccessKey")} />
      </FormField>
      <FormField
        label="Public gallery domain (optional)"
        error={errors.publicGalleryDomain?.message}
        hint={
          inherited
            ? "Optional backup host for static gallery HTML on the bucket. Guest QRs use majaabooth.my."
            : "Optional. Cloudflare public bucket URL or a custom domain — fallback if majaabooth.my is down."
        }
      >
        <Input
          className="bg-background/60"
          placeholder="https://your-bucket.example.com (optional)"
          readOnly={inherited}
          {...form.register("publicGalleryDomain")}
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          {inherited ? "Save booth-only cloud override" : "Save cloud gallery configuration"}
        </Button>
        {deviceOverride && onClear && (
          <Button type="button" variant="ghost" disabled={saving} onClick={onClear}>
            {clearLabel}
          </Button>
        )}
      </div>
    </form>
  );
}

/** Cloudflare Workers AI token (AI photobooth + lenticular AI). */
export function AiConfigForm({
  current,
  source,
  saving,
  onSave,
  onClear,
  clearLabel = "Remove",
}: {
  current: AiConfigPublic | undefined;
  source?: ConfigSource;
  saving: boolean;
  onSave: (values: AiConfigInput) => Promise<unknown>;
  onClear?: (() => void) | undefined;
  clearLabel?: string;
}) {
  const configured = !!current?.configured;
  const inherited = configured && source === "organization";
  const deviceOverride = configured && source === "device";

  const schema = z.object({
    accountId: deviceOverride ? z.string() : z.string().trim().min(3, "Required"),
    apiToken: deviceOverride ? z.string() : z.string().trim().min(1, "Required"),
  });
  const form = useForm<AiConfigInput>({ resolver: zodResolver(schema), defaultValues: { accountId: "", apiToken: "" } });

  useEffect(() => {
    form.reset({
      accountId: inherited && current?.accountIdHint ? current.accountIdHint : "",
      apiToken: "",
    });
  }, [current?.accountIdHint, current?.updatedAt, inherited, form]);

  const errors = form.formState.errors;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit((values) => onSave(values))}>
      {inherited && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          <span className="font-semibold text-emerald-200">Linked to organization Workers AI</span>
          <span className="mt-1 block text-xs font-normal text-emerald-100/80">
            {current?.accountIdHint && (
              <>
                Account hint <strong className="font-mono">{current.accountIdHint}</strong>
              </>
            )}
            {current?.tokenHint && (
              <>
                {current?.accountIdHint ? " · " : ""}
                Token {current.tokenHint}
              </>
            )}
          </span>
        </p>
      )}
      {deviceOverride && (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-glow">
          Configured on this machine ✓
          <span className="ml-2 font-normal text-muted-foreground">
            Account {current?.accountIdHint}
            {current?.tokenHint && ` · token ${current.tokenHint}`}
          </span>
        </p>
      )}
      <FormField
        label="Cloudflare account ID"
        error={errors.accountId?.message}
        hint={
          inherited
            ? "Hint from organization — replace with full ID only when saving a booth override"
            : deviceOverride
              ? "Leave blank to keep the saved account"
              : undefined
        }
      >
        <Input
          className="bg-background/60"
          placeholder="32-character account ID"
          readOnly={inherited}
          {...form.register("accountId")}
        />
      </FormField>
      <FormField
        label="Workers AI API token"
        error={errors.apiToken?.message}
        hint={
          inherited
            ? "Enter only to set a booth-only override"
            : deviceOverride
              ? "Leave blank to keep the saved token"
              : "Cloudflare API token with Workers AI Read + Edit"
        }
      >
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("apiToken")} />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          {inherited ? "Save booth-only AI override" : "Save AI configuration"}
        </Button>
        {deviceOverride && onClear && (
          <Button type="button" variant="ghost" disabled={saving} onClick={onClear}>
            {clearLabel}
          </Button>
        )}
      </div>
    </form>
  );
}

function FormField({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="mt-2">{children}</div>
      {error ? (
        <p className="mt-1 text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
