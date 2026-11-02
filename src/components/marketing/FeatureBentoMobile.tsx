import { features } from "@/data/marketing";
import { SectionHeading } from "./primitives";

export function FeatureBentoMobileSimple() {
  return (
    <section className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div id="features">
          <SectionHeading
            eyebrow="Features"
            title={
              <>
                Everything Your <span className="glow-text">Booth</span> Needs.
              </>
            }
            sub="Photo booth app, cloud galleries, AI, layouts, and fleet management."
          />
        </div>
        <ul className="mt-8 space-y-3">
          {features.map((f) => (
            <li key={f.title} className="glass rounded-2xl p-4">
              <h3 className="text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
