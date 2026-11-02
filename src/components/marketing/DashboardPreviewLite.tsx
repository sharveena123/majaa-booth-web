import {
  LayoutDashboard,
  MonitorSmartphone,
  ShoppingBag,
  Wallet,
  Settings,
  Search,
  Bell,
  Monitor,
  CalendarDays,
  Sparkles,
  Lock,
} from "lucide-react";

const nav = [
  { icon: LayoutDashboard, label: "Overview", active: true },
  { icon: MonitorSmartphone, label: "Machines" },
  { icon: ShoppingBag, label: "Orders" },
  { icon: Wallet, label: "Revenue" },
  { icon: Settings, label: "Settings" },
];

const stats = [
  { icon: Monitor, label: "Active Machines", value: "8", delta: "+2 this month" },
  { icon: CalendarDays, label: "Upcoming Events", value: "12", delta: "Next: Sat" },
  { icon: Wallet, label: "Bookings Revenue", value: "RM12,480", delta: "+18.4%" },
  { icon: Sparkles, label: "AI Photos", value: "1,284", delta: "+342 wk" },
];

const machines = [
  { name: "Booth A · KL", on: true },
  { name: "Booth B · PJ", on: true },
  { name: "Mirror 01", on: true },
  { name: "360 Spin", on: false },
];

/** Static dashboard mock — no Framer Motion (mobile hero). */
export function DashboardPreviewLite() {
  return (
    <div className="glass overflow-hidden !rounded-2xl bg-deep/95 text-[11px]">
      <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-primary/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-primary-glow/50" />
        <span className="h-2.5 w-2.5 rounded-full bg-highlight/40" />
        <span className="ml-3 text-muted-foreground">Majaa — Business</span>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-1.5 text-muted-foreground">
            <Search className="h-3.5 w-3.5" /> Search…
          </div>
          <div className="relative grid h-7 w-7 place-items-center rounded-full border border-border">
            <Bell className="h-3.5 w-3.5" />
          </div>
          <div className="grid h-7 w-7 place-items-center rounded-full bg-gradient-primary text-[10px] font-bold">S</div>
        </div>
        <p className="mt-4 text-sm font-semibold">Welcome back, Sharveena</p>
        <p className="text-muted-foreground">Here's your booth business today.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {stats.map(({ icon: I, label, value, delta }) => (
            <div key={label} className="rounded-xl border border-border bg-background/50 p-2.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <I className="h-3 w-3 text-primary-glow" />
                {label}
              </div>
              <p className="mt-1.5 text-base font-bold">{value}</p>
              <p className="text-primary-glow">{delta}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-xl border border-border bg-background/50 p-3">
          <p className="mb-2 text-muted-foreground">Machine status</p>
          {machines.map((m) => (
            <div key={m.name} className="flex items-center justify-between py-1.5">
              <span>{m.name}</span>
              {m.on ? (
                <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-primary-glow">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-glow" /> Online
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                  <Lock className="h-2.5 w-2.5" /> Locked
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
