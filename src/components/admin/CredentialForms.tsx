import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AiConfigInput, AiConfigPublic, CloudConfigInput, CloudConfigPublic } from "@/lib/api/types";

/** R2 bucket credentials. Secret fields may be left blank on update to keep what is stored. */
export function CloudConfigForm({
  current,
  saving,
  onSave,
  onClear,
  clearLabel = "Remove",
}: {
  current: CloudConfigPublic | undefined;
  saving: boolean;
  onSave: (values: CloudConfigInput) => Promise<unknown>;
  onClear?: (() => void) | undefined;
  clearLabel?: string;
}) {
  const configured = !!current?.configured;
  const schema = z.object({
    accountOrEndpoint: configured ? z.string() : z.string().trim().min(3, "Required"),
    bucketName: z.string().trim().min(1, "Required"),
    accessKeyId: configured ? z.string() : z.string().trim().min(1, "Required"),
    secretAccessKey: configured ? z.string() : z.string().trim().min(1, "Required"),
    publicGalleryDomain: z.string().trim().min(3, "Required"),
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
  const keep = configured ? "Leave blank to keep the saved value" : undefined;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit((values) => onSave(values))}>
      {configured && (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-glow">
          Configured ✓
          <span className="ml-2 font-normal text-muted-foreground">
            Bucket {current?.bucketName} · account {current?.endpointHint}
            {current?.accessKeyHint && ` · key ${current.accessKeyHint}`}
          </span>
        </p>
      )}
      <FormField label="Cloudflare account ID or R2 endpoint" error={errors.accountOrEndpoint?.message} hint={keep}>
        <Input
          className="bg-background/60"
          placeholder="https://<account>.r2.cloudflarestorage.com"
          {...form.register("accountOrEndpoint")}
        />
      </FormField>
      <FormField label="Bucket name" error={errors.bucketName?.message}>
        <Input className="bg-background/60" {...form.register("bucketName")} />
      </FormField>
      <FormField label="Access key ID" error={errors.accessKeyId?.message} hint={keep}>
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("accessKeyId")} />
      </FormField>
      <FormField label="Secret access key" error={errors.secretAccessKey?.message} hint={keep}>
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("secretAccessKey")} />
      </FormField>
      <FormField label="Public gallery domain" error={errors.publicGalleryDomain?.message}>
        <Input className="bg-background/60" placeholder="gallery.example.com" {...form.register("publicGalleryDomain")} />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          Save R2 configuration
        </Button>
        {configured && onClear && (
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
  saving,
  onSave,
  onClear,
  clearLabel = "Remove",
}: {
  current: AiConfigPublic | undefined;
  saving: boolean;
  onSave: (values: AiConfigInput) => Promise<unknown>;
  onClear?: (() => void) | undefined;
  clearLabel?: string;
}) {
  const configured = !!current?.configured;
  const schema = z.object({
    accountId: configured ? z.string() : z.string().trim().min(3, "Required"),
    apiToken: configured ? z.string() : z.string().trim().min(1, "Required"),
  });
  const form = useForm<AiConfigInput>({ resolver: zodResolver(schema), defaultValues: { accountId: "", apiToken: "" } });

  useEffect(() => {
    form.reset({ accountId: "", apiToken: "" });
  }, [current?.updatedAt, form]);

  const errors = form.formState.errors;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit((values) => onSave(values))}>
      {configured && (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-glow">
          Configured ✓
          <span className="ml-2 font-normal text-muted-foreground">
            Account {current?.accountIdHint}
            {current?.tokenHint && ` · token ${current.tokenHint}`}
          </span>
        </p>
      )}
      <FormField
        label="Cloudflare account ID"
        error={errors.accountId?.message}
        hint={configured ? "Leave blank to keep the saved account" : undefined}
      >
        <Input className="bg-background/60" placeholder="32-character account ID" {...form.register("accountId")} />
      </FormField>
      <FormField
        label="Workers AI API token"
        error={errors.apiToken?.message}
        hint={configured ? "Leave blank to keep the saved token" : "Cloudflare API token with Workers AI Read + Edit"}
      >
        <Input className="bg-background/60" type="password" autoComplete="off" {...form.register("apiToken")} />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          Save AI configuration
        </Button>
        {configured && onClear && (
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
