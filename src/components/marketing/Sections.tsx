import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useInView, useScroll, useTransform } from "framer-motion";
import { useLandingMotion } from "./use-landing-motion";
import { ChevronDown, MessageCircle, Plug, SlidersHorizontal, Camera } from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import { faqs, WHATSAPP_QUOTE_URL } from "@/data/marketing";
import { useIsDesktop } from "@/hooks/use-media-query";
import { EASE, landingAnchorClass, SectionHeading, SectionReveal, Logo } from "./primitives";
import { scrollToId } from "./Navbar";
import { FeatureBentoMobileSimple } from "./FeatureBentoMobile";
import { HowItWorksMobile } from "./HowItWorksMobile";

const FeatureBentoGrid = lazy(() =>
  import("./FeatureBento").then((m) => ({ default: m.FeatureBentoGrid })),
);

/* ---------- Features ---------- */
export function FeatureSection() {
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <FeatureBentoMobileSimple />;
  return (
    <Suspense fallback={<FeatureBentoMobileSimple />}>
      <FeatureBentoGrid />
    </Suspense>
  );
}

const HowItWorksAnimated = lazy(() =>
  import("./PlatformShowcase").then((m) => ({ default: m.HowItWorks })),
);

/* ---------- How it works ---------- */
export function HowItWorks() {
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <HowItWorksMobile />;
  return (
    <Suspense fallback={<HowItWorksMobile />}>
      <HowItWorksAnimated />
    </Suspense>
  );
}

// /* ---------- How it works ---------- */
// const steps = [
//   { icon: Plug, title: "Connect Your Booth", desc: "Install MajaaBooth, plug in your camera and printer, and activate your license." },
//   { icon: SlidersHorizontal, title: "Configure Your Experience", desc: "Pick modes, design layouts, and set AI styles for each event." },
//   { icon: Camera, title: "Capture and Share", desc: "Guests snap, print, and scan to take their memories home." },
// ];

// export function HowItWorks() {
//   const ref = useRef<HTMLDivElement>(null);
//   const inView = useInView(ref, { once: true, margin: "-120px" });
//   return (
//     <section id="how-it-works" className="scroll-mt-24 py-28">
//       <div className="mx-auto max-w-6xl px-6">
//         <SectionHeading eyebrow="How it works" title={<>From Setup to <span className="glow-text">Showtime.</span></>} />
//         <div ref={ref} className="relative mt-20 grid gap-12 md:grid-cols-3 md:gap-8">
//           <div className="absolute left-7 top-0 h-full w-px bg-border md:left-[16%] md:right-[16%] md:top-7 md:h-px md:w-auto">
//             <motion.div initial={{ scale: 0 }} animate={inView ? { scale: 1 } : {}} transition={{ duration: 1.6, ease: EASE }}
//               className="h-full w-full origin-top bg-gradient-primary md:origin-left" />
//           </div>
//           {steps.map(({ icon: I, title, desc }, i) => (
//             <motion.div key={title} initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}}
//               transition={{ delay: 0.3 + i * 0.4, duration: 0.7, ease: EASE }}
//               className="relative flex gap-6 md:flex-col md:items-center md:text-center">
//               <motion.div initial={{ boxShadow: "0 0 0 0 transparent" }} animate={inView ? { boxShadow: ["0 0 0 0 transparent", "var(--shadow-glow-lg)", "var(--shadow-glow)"] } : {}}
//                 transition={{ delay: 0.3 + i * 0.4, duration: 1.2 }}
//                 className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-primary-glow/40 bg-deep">
//                 <I className="h-6 w-6 text-primary-glow" />
//               </motion.div>
//               <div>
//                 <p className="label md:mt-6">Step {i + 1}</p>
//                 <h3 className="mt-2 text-xl font-semibold">{title}</h3>
//                 <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
//               </div>
//             </motion.div>
//           ))}
//         </div>
//       </div>
//     </section>
//   );
// }

/* ---------- Contact ---------- */
export function ContactSection() {
  return (
    <section className="landing-section pt-16 pb-20 sm:pt-20 sm:pb-28">
      <div className="mx-auto max-w-3xl px-6">
        <div id="contact" className={landingAnchorClass}>
          <SectionHeading
            eyebrow="Contact Us"
            title={
              <>
                Contact us for <span className="glow-text">quotation</span>
              </>
            }
            sub="Tell us about your booths and events — we'll recommend a plan and send pricing on WhatsApp."
          />
        </div>
        <SectionReveal className="mt-12">
          <div className="glass mx-auto max-w-lg p-10 text-center">
            <p className="text-lg text-muted-foreground">
              Plans are tailored to your machines and features. Message us for a custom quote — no checkout required.
            </p>
            <a
              href={WHATSAPP_QUOTE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn mt-8 inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-5 w-5" aria-hidden />
              Chat on WhatsApp
            </a>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
export function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="landing-section pt-16 pb-20 sm:pt-20 sm:pb-28">
      <div className="mx-auto max-w-3xl px-6">
        <div id="faq" className={landingAnchorClass}>
          <SectionHeading eyebrow="FAQ" title={<>Got <span className="glow-text">Questions?</span></>} />
        </div>
        <SectionReveal className="mt-14 space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className={`glass !rounded-2xl transition-colors ${isOpen ? "border-primary-glow/40" : ""}`}>
                <h3>
                  <button id={`faq-b-${i}`} aria-expanded={isOpen} aria-controls={`faq-p-${i}`} onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-medium">
                    {f.q}
                    <ChevronDown className={`h-5 w-5 shrink-0 text-primary-glow transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div id={`faq-p-${i}`} role="region" aria-labelledby={`faq-b-${i}`}
                      initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                      <p className="px-6 pb-5 text-muted-foreground">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </SectionReveal>
      </div>
    </section>
  );
}

/* ---------- Final CTA ---------- */
const FINAL_CTA_GLOW =
  "landing-blur-orb landing-cta-glow pointer-events-none absolute left-1/2 top-1/2 h-[min(92vw,480px)] w-[min(115vw,720px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/30 blur-[100px] sm:h-[520px] sm:w-[900px] sm:blur-[130px] lg:h-[600px] lg:blur-[150px]";

export function FinalCTA() {
  const { lite } = useLandingMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.7, 1.1, 0.9]);
  const op = useTransform(scrollYProgress, [0, 0.5], [0.3, 1]);
  return (
    <section ref={ref} className="landing-section relative overflow-hidden py-24 sm:py-36">
      {lite ? (
        <div className={FINAL_CTA_GLOW} />
      ) : (
        <motion.div style={{ scale, opacity: op }} className={FINAL_CTA_GLOW} />
      )}
      <SectionReveal className="relative mx-auto max-w-3xl px-6 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-6xl">Ready to <span className="glow-text">Elevate</span> Your Photo Booth Business?</h2>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
          Bring your booths, cloud galleries, and guest experiences together with MajaaBooth.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link to="/signup" className="glow-btn">Get Started</Link>
          <button onClick={() => scrollToId("features")} className="ghost-btn">Explore Features</button>
        </div>
      </SectionReveal>
    </section>
  );
}

/* ---------- Footer ---------- */
export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">Premium photo booth software and business platform for modern booth professionals.</p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="label">Product</p>
          <button onClick={() => scrollToId("features")} className="block text-muted-foreground hover:text-foreground">Features</button>
          <button onClick={() => scrollToId("contact")} className="block text-muted-foreground hover:text-foreground">Contact Us</button>
          <Link to="/login" className="block text-muted-foreground hover:text-foreground">Sign In</Link>
          <Link to="/signup" className="block text-muted-foreground hover:text-foreground">Get Started</Link>
        </div>
        <div className="space-y-3 text-sm">
          <p className="label">Legal</p>
          <Link to="/privacy" className="block text-muted-foreground hover:text-foreground">Privacy Policy</Link>
          <Link to="/terms" className="block text-muted-foreground hover:text-foreground">Terms of Service</Link>
        </div>
      </div>
      <p className="border-t border-border py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} MajaaBooth. All rights reserved.</p>
    </footer>
  );
}
