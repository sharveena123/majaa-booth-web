import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { useIsMdUp } from "@/hooks/use-media-query";
import { DashboardPreview } from "./DashboardPreview";
import { EASE, fadeUp, fadeUpMobile, stagger, staggerMobile } from "./primitives";
import { scrollToId } from "./Navbar";
import { RotatingWord } from "./RotatingWord";

const TRUST = ["Works offline at the venue", "Instant QR cloud galleries", "Every booth, one dashboard"];

function HeroSectionMobile() {
  const reduce = useReducedMotion();

  return (
    <section className="landing-section landing-hero relative overflow-x-hidden pb-16 pt-[max(6.75rem,env(safe-area-inset-top,0px)+5.25rem)] sm:pb-20">
      <div className="pointer-events-none absolute inset-0 canvas-bg opacity-60" />
      <div className="pointer-events-none absolute -left-20 top-24 h-44 w-44 rounded-full mobile-hero-glow opacity-45" />
      <div className="pointer-events-none absolute -right-28 top-8 h-72 w-72 rounded-full mobile-hero-glow opacity-90" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-background" />

      <div className="relative mx-auto max-w-lg px-4 sm:max-w-7xl sm:px-6">
        <motion.div
          variants={staggerMobile(0.06, 0.07)}
          initial={reduce ? false : "hidden"}
          animate={reduce ? undefined : "show"}
          className="relative z-10 w-full min-w-0"
        >
          <motion.p variants={fadeUpMobile} className="label mt-6 mb-4">
            All-in-one booth platform
          </motion.p>
          <motion.h1
            variants={fadeUpMobile}
            className="overflow-visible text-[2.15rem] font-bold leading-[1.22] tracking-[-0.035em] sm:text-[2.45rem]"
          >
            <span className="text-foreground/95">Make every event feel</span>
            <span className="mt-1 block overflow-visible pb-1 sm:mt-0.5">
              <RotatingWord className="text-[1.06em] sm:text-[1.08em]" />
            </span>
          </motion.h1>
          <motion.p variants={fadeUpMobile} className="mt-4 max-w-[36ch] text-[0.98rem] leading-relaxed text-muted-foreground sm:text-base">
            Run the booth on the floor and your fleet in the cloud — AI moments, instant QR galleries, and live machine
            status in one place.
          </motion.p>

          <motion.div variants={fadeUpMobile} className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:items-center">
            <Link to="/signup" className="glow-btn w-full justify-center shadow-glow-lg sm:flex-1">
              Get Started Free
            </Link>
            <button
              type="button"
              onClick={() => scrollToId("how-it-works")}
              className="ghost-btn w-full justify-center !py-3 !text-sm sm:flex-1"
            >
              See it in action
            </button>
          </motion.div>

          <motion.div variants={fadeUpMobile} className="mt-7 flex flex-wrap gap-2">
            {TRUST.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/30 px-3 py-1.5 text-[11px] text-muted-foreground sm:text-xs"
              >
                <span className="h-1 w-1 shrink-0 rounded-full bg-primary-glow shadow-[0_0_6px_oklch(0.72_0.18_306/55%)]" />
                {item}
              </span>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function HeroSectionDesktop() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const copyO = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const dashY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const dashS = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.9]);
  const glowX = useTransform(scrollYProgress, [0, 1], ["0%", "-20%"]);

  return (
    <section ref={ref} className="relative overflow-hidden pb-28 pt-32 md:min-h-[min(100vh,920px)] md:pb-32 md:pt-36 lg:min-h-screen lg:pt-40">
      <div className="pointer-events-none absolute inset-0 canvas-bg opacity-60" />
      <motion.div
        style={{ x: glowX }}
        className="pointer-events-none absolute -right-40 top-10 h-[640px] w-[640px] rounded-full bg-primary/25 blur-[140px] animate-drift"
      />
      <div className="pointer-events-none absolute left-[-10%] top-[40%] h-[380px] w-[380px] rounded-full bg-highlight/10 blur-[120px]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] xl:gap-8">
        <motion.div
          style={{ y: copyY, opacity: copyO }}
          variants={stagger(0.08, 0.05)}
          initial="hidden"
          animate="show"
          className="relative z-10 w-full min-w-0 justify-self-start"
        >
          <motion.h1
            variants={fadeUp}
            className="mt-4 overflow-visible pb-2 text-[2.15rem] font-bold leading-[1.28] tracking-[-0.03em] md:mt-6 md:text-[2.35rem] lg:text-[2.5rem] xl:text-[3.75rem]"
          >
            <span className="text-foreground/95">Make every event feel </span>
            <RotatingWord className="text-[1.02em] sm:text-[1.04em]" />
          </motion.h1>
          <motion.p variants={fadeUp} className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            Majaa runs your booth on the floor and your fleet in the cloud — AI moments, instant QR galleries, and live
            machine status in one place.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
            <Link to="/signup" className="glow-btn shadow-glow-lg">
              Get Started Free
            </Link>
            <button
              type="button"
              onClick={() => scrollToId("how-it-works")}
              className="ghost-btn !rounded-full !py-3 !text-sm"
            >
              See it in action
            </button>
          </motion.div>
          <motion.ul variants={fadeUp} className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-4 sm:gap-y-2">
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                <span className="h-1 w-1 rounded-full bg-primary-glow" />
                {item}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div style={{ y: dashY, scale: dashS }} className="relative w-full min-w-0 [perspective:2000px] md:justify-self-end">
          <motion.div
            initial={reduce ? false : { opacity: 0, rotateY: -35, rotateX: 20, x: 80 }}
            animate={{ opacity: 1, rotateY: -14, rotateX: 8, x: 0 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.3 }}
            className="relative origin-left md:w-full md:max-w-none lg:scale-[1.02] xl:w-[106%]"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="animate-float-slow">
              <DashboardPreview lite={false} />
            </div>
            <div
              className="glass absolute -left-4 top-1/3 hidden !rounded-2xl bg-deep/90 px-3 py-2.5 text-[10px] animate-float md:block md:px-4 md:py-3 md:text-xs lg:-left-6"
              style={{ transform: "translateZ(60px)" }}
            >
              <p className="text-muted-foreground">AI portraits</p>
              <p className="font-semibold">+342 this week</p>
            </div>
            <div
              className="glass absolute -bottom-4 left-[18%] hidden !rounded-2xl bg-deep/90 px-3 py-2.5 text-[10px] md:block md:px-4 md:py-3 md:text-xs lg:-bottom-6 lg:left-1/4"
              style={{ transform: "translateZ(90px)", animation: "float-y 7s ease-in-out infinite 1s" }}
            >
              <p className="text-muted-foreground">Gallery uploaded</p>
              <p className="font-semibold text-primary-glow">248 photos · QR ready</p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export function HeroSection() {
  const isMdUp = useIsMdUp();
  if (!isMdUp) return <HeroSectionMobile />;
  return <HeroSectionDesktop />;
}
