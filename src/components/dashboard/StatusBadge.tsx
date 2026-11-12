import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isMockApi } from "@/lib/api/client";
import type { DeviceConnectivity, OrderStatus } from "@/lib/api/types";

const orderStyles: Record<OrderStatus, string> = {
  inquiry: "bg-muted text-muted-foreground",
  quoted: "bg-primary/15 text-primary-glow",
  confirmed: "bg-primary/25 text-foreground",
  completed: "bg-highlight/20 text-highlight",
  cancelled: "bg-destructive/15 text-destructive",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant="secondary" className={cn("capitalize", orderStyles[status])}>
      {status}
    </Badge>
  );
}

const connectivityHelp: Record<DeviceConnectivity, string> = {
  online: "Last booth heartbeat within 2 hours.",
  stale: "No heartbeat for 2–48 hours. The booth may be offline or in storage.",
  offline: "No heartbeat for over 48 hours.",
};

export function ConnectivityBadge({
  status,
  lastOnlineAt,
}: {
  status: DeviceConnectivity;
  lastOnlineAt?: string | null;
}) {
  const map = {
    online: "bg-primary/20 text-primary-glow",
    stale: "bg-highlight/15 text-highlight",
    offline: "bg-muted text-muted-foreground",
  };
  const label = isMockApi && status !== "offline" ? `${status} (demo)` : status;
  let detail = connectivityHelp[status];
  if (lastOnlineAt) {
    try {
      detail += ` Last seen ${format(parseISO(lastOnlineAt), "d MMM yyyy, HH:mm")}.`;
    } catch {
      /* ignore bad ISO */
    }
  }

  const badge = (
    <Badge variant="secondary" className={cn("cursor-default capitalize", map[status])}>
      {label}
    </Badge>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-[16rem] text-left">
        {detail}
      </TooltipContent>
    </Tooltip>
  );
}

export function LockBadge({ locked }: { locked: boolean }) {
  return (
    <Badge variant="secondary" className={locked ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary-glow"}>
      {locked ? "Locked" : "Unlocked"}
    </Badge>
  );
}
