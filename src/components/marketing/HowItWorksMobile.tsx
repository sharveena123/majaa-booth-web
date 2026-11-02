import { Check, Cloud, LayoutDashboard, MonitorPlay, QrCode } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SectionHeading } from "./primitives";

const pillars: {
  icon: LucideIcon;
  title: string;
  desc: string;
  points: string[];
}[] = [
  {
    icon: MonitorPlay,
    title: "Run the booth",
    desc: "One app on your PC handles the guest screen, camera and printer.",
    points: ["Photo, AI & lenticular modes", "Works offline, syncs when back online", "Built for touchscreens"],
  },
  {
    icon: LayoutDashboard,
    title: "Manage online",
    desc: "Log in from any browser to see machines, bookings and revenue.",
    points: ["Turn features on per booth", "Track events and orders", "Your whole fleet in one place"],
  },
  {
    icon: QrCode,
    title: "Get their photos",
    desc: "Guests scan a QR code. No app, no account.",
    points: ["QR on prints or the booth screen", "Photos appear as they upload", "Download straight to their phone"],
  },
];

export function HowItWorksMobile() {
  return (
    <section id="how-it-works" className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title={
            <>
              Snap at the event. <span className="glow-text">Share in seconds.</span>
            </>
          }
          sub="Three simple parts that work together, so you run the booth and your guests get their photos."
        />
        <ul className="mt-10 space-y-4">
          {pillars.map(({ icon: Icon, title, desc, points }) => (
            <li key={title} className="glass rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-primary/15">
                  <Icon className="h-5 w-5 text-primary-glow" />
                </span>
                <h3 className="text-lg font-semibold">{title}</h3>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{desc}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                {points.map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" />
                    {pt}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Cloud className="h-4 w-4 text-primary-glow" />
          Photos upload automatically · guests scan to download
        </p>
      </div>
    </section>
  );
}
