import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { useLiteMotion } from "./use-landing-motion";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Offset for in-page nav jumps (fixed header + safe area). Use on `id` section targets. */
export const landingAnchorClass =
  "scroll-mt-[calc(env(safe-area-inset-top,0px)+6.25rem)]";

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

/** Lighter entrance for phones — opacity + translate only, no blur filters. */
export const fadeUpMobile: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

export const stagger = (s = 0.08, d = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: s, delayChildren: d } },
});

export const staggerMobile = (s = 0.07, d = 0.05): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: s, delayChildren: d } },
});

export function SectionReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const lite = useLiteMotion();
  if (lite) {
    return (
      <motion.div
        className={className}
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-48px" }}
        transition={{ duration: 0.55, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ eyebrow, title, sub }: { eyebrow: string; title: ReactNode; sub?: string }) {
  return (
    <SectionReveal className="mx-auto max-w-2xl text-center">
      <p className="label">{eyebrow}</p>
      <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h2>
      {sub && <p className="mt-5 text-lg text-muted-foreground">{sub}</p>}
    </SectionReveal>
  );
}

export const MAJAA_LOGO_SRC = "/majaa-logo.png";

export function Logo({ className = "", showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={MAJAA_LOGO_SRC}
        alt=""
        width={80}
        height={80}
        decoding="async"
        className="h-14 w-14 shrink-0 object-contain"
      />
      {showWordmark ? <span className="text-2xl font-bold tracking-tight">Majaa</span> : null}
    </span>
  );
}
