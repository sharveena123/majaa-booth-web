import type { ConfigSource } from "@/lib/api/types";

/** Shows where a booth's effective cloud gallery / AI config comes from. */
export function ConfigSourceBadge({
  source,
  configured,
}: {
  source: ConfigSource | undefined;
  configured?: boolean;
}) {
  if (!source) return null;
  const linked = configured && source !== "none";
  const label =
    source === "device"
      ? linked
        ? "Linked · this machine"
        : "This machine override"
      : source === "organization"
        ? linked
          ? "Linked · organization"
          : "Organization (not set)"
        : "Not linked · booth local settings";
  const active = linked || source === "device";
  return (
    <span
      className={
        active
          ? "rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-glow"
          : "rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
      }
    >
      {label}
    </span>
  );
}
