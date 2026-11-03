import { Check, Cloud, LayoutDashboard, MonitorPlay, QrCode } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE, landingAnchorClass, SectionHeading } from "./primitives";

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
    desc: "Log in from any browser to see machines, galleries, and AI usage.",
    points: ["Turn features on per booth", "Monitor connectivity and status", "Every booth, one dashboard"],
  },
  {
    icon: QrCode,
    title: "Get their photos",
    desc: "Guests scan a QR code. No app, no account.",
    points: ["QR on prints or the booth screen", "Photos appear as they upload", "Download straight to their phone"],
  },
];

const N = pillars.length;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.85 };

/** Which step is closest to the focal line while scrolling. */
function useScrollActiveStep(cardRefs: React.MutableRefObject<(HTMLDivElement | null)[]>) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const measure = () => {
      const focal = window.innerHeight * 0.4;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const anchor = rect.top + rect.height * 0.32;
        const dist = Math.abs(anchor - focal);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      });

      setActive((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [cardRefs]);

  return active;
}

function StepCard({
  pillar,
  index,
  active,
  setRef,
}: {
  pillar: (typeof pillars)[number];
  index: number;
  active: number;
  setRef: (el: HTMLDivElement | null) => void;
}) {
  const { icon: Icon, title, desc, points } = pillar;
  const isActive = active === index;
  const isPast = index < active;

  return (
    <motion.div ref={setRef} className="scroll-mt-24 py-2">
      <motion.article
        animate={{
          opacity: isActive ? 1 : isPast ? 0.72 : 0.48,
          scale: isActive ? 1 : 0.975,
          y: isActive ? 0 : isPast ? -6 : 8,
        }}
        transition={SPRING}
        className={cn(
          "relative overflow-hidden rounded-3xl border p-6 transition-[box-shadow] duration-500",
          isActive
            ? "border-primary/45 bg-background shadow-[0_0_0_1px_oklch(0.72_0.18_306_/_25%),0_20px_50px_-24px_oklch(0.56_0.25_302_/_45%)]"
            : "border-border/70 bg-background/50 shadow-none",
        )}
      >
        <motion.div
          aria-hidden
          animate={{ opacity: isActive ? 1 : 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_100%_0%,oklch(0.56_0.25_302_/_18%),transparent_55%)]"
        />

        <div className="relative flex items-center gap-3">
          <motion.span
            animate={{
              scale: isActive ? 1.05 : 1,
              boxShadow: isActive
                ? "0 0 0 3px oklch(0.72 0.18 306 / 35%), 0 8px 24px -8px oklch(0.56 0.25 302 / 40%)"
                : "0 0 0 0px transparent",
            }}
            transition={SPRING}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-border bg-primary/15"
          >
            <Icon className={cn("h-6 w-6", isActive ? "text-primary-glow" : "text-muted-foreground")} />
          </motion.span>
          <div className="min-w-0">
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                isActive ? "text-primary-glow" : "text-muted-foreground",
              )}
            >
              Step {index + 1} of {N}
            </p>
            <h3 className={cn("text-xl font-semibold leading-tight", !isActive && "text-muted-foreground")}>
              {title}
            </h3>
          </div>
        </div>

        <motion.p
          animate={{ opacity: isActive ? 1 : 0.75 }}
          className="relative mt-4 text-sm leading-relaxed text-muted-foreground"
        >
          {desc}
        </motion.p>

        <ul className="relative mt-4 space-y-2 text-sm">
          {points.map((pt, pi) => (
            <motion.li
              key={pt}
              initial={false}
              animate={{
                opacity: isActive ? 1 : 0.55,
                x: isActive ? 0 : -4,
              }}
              transition={{ ...SPRING, delay: isActive ? pi * 0.04 : 0 }}
              className="flex gap-2 text-muted-foreground"
            >
              <Check
                className={cn("mt-0.5 h-4 w-4 shrink-0", isActive ? "text-primary-glow" : "text-muted-foreground/60")}
              />
              {pt}
            </motion.li>
          ))}
        </ul>
      </motion.article>
    </motion.div>
  );
}

function ScrollHighlightSteps() {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const active = useScrollActiveStep(cardRefs);

  const setRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      cardRefs.current[index] = el;
    },
    [],
  );

  return (
    <div className="relative mt-8 lg:hidden">
      <div className="mx-auto max-w-lg space-y-6 px-4 sm:px-6">
        {pillars.map((pillar, i) => (
          <StepCard key={pillar.title} pillar={pillar} index={i} active={active} setRef={setRef(i)} />
        ))}
      </div>
    </div>
  );
}

function StaticList() {
  return (
    <ul className="mt-10 space-y-4 lg:hidden">
      {pillars.map(({ icon: Icon, title, desc, points }) => (
        <li key={title} className="rounded-2xl border border-border bg-background p-5">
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
  );
}

export function HowItWorksMobile() {
  const reduce = useReducedMotion();

  return (
    <section id="how-it-works" className={`py-16 sm:py-20 lg:hidden ${landingAnchorClass}`}>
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
        {reduce ? <StaticList /> : <ScrollHighlightSteps />}
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Cloud className="h-4 w-4 text-primary-glow" />
          Photos upload automatically · guests scan to download
        </p>
      </div>
    </section>
  );
}
