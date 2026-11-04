import { features } from "@/data/marketing";
import type { LucideIcon } from "lucide-react";
import { landingAnchorClass, SectionHeading } from "./primitives";

const ICON_STROKE = 1.75;

function FeatureIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="mb-2.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/[0.08]">
      <Icon className="h-[18px] w-[18px] text-white" strokeWidth={ICON_STROKE} aria-hidden />
    </span>
  );
}

export function FeatureBentoMobileSimple() {
  return (
    <section className="relative pt-16 pb-16 sm:pt-20 sm:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div id="features" className={landingAnchorClass}>
          <SectionHeading
            eyebrow="Features"
            title={
              <>
                Everything Your <span className="glow-text">Booth</span> Needs.
              </>
            }
            sub="Capture, AI, cloud galleries, and custom layouts — in one platform."
          />
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3">
          {features.map((f) => (
            <li key={f.title} className="glass flex h-full flex-col rounded-2xl p-3.5 sm:p-4">
              <FeatureIcon icon={f.icon} />
              <h3 className="text-sm font-semibold leading-snug">{f.title}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">{f.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
