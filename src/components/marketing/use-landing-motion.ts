import { useReducedMotion } from "framer-motion";
import { useIsMobileDashboard } from "@/hooks/use-media-query";

/** Mobile + reduced-motion: skip scroll-linked FX, infinite loops, blur filters, backdrop-blur. */
export function useLandingMotion() {
  const reduce = useReducedMotion();
  const isMobile = useIsMobileDashboard();
  const lite = reduce || isMobile;
  return { reduce, isMobile, lite };
}

/** Drop-in replacement for `useReducedMotion()` on the landing page. */
export function useLiteMotion() {
  return useLandingMotion().lite;
}
