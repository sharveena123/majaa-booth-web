import type { ConfigSource } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Whether cloud gallery / Workers AI is effectively linked for this booth (org or device override). */
export function ConfigSourceBadge({
  source,
  configured,
  className,
}: {
  source: ConfigSource | undefined;
  configured: boolean | undefined;
  className?: string;
}) {
  const linked = !!configured && source && source !== "none";
  const label = !linked
    ? "Not linked"
    : source === "organization"
      ? "Linked · organization"
      : "Linked · this machine";

  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        !linked && "border-border text-muted-foreground",
        linked && source === "organization" && "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
        linked && source === "device" && "border-primary/40 bg-primary/10 text-primary-glow",
        className,
      )}
    >
      {label}
    </span>
  );
}
