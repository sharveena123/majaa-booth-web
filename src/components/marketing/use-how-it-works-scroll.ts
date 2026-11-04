import { useLayoutEffect, useEffect, useRef, useState, type RefObject } from "react";

const STEP_DELTA = 56;

function stickyTopPx(pin: HTMLElement, fallback = 96) {
  const raw = getComputedStyle(pin).top;
  const px = parseFloat(raw);
  if (Number.isFinite(px)) return px;

  const header = document.querySelector("header");
  const bottom = header?.getBoundingClientRect().bottom;
  if (bottom != null && bottom > 0) return bottom + 12;
  return fallback;
}

function isPinLocked(section: HTMLElement, pin: HTMLElement, stickyTop: number) {
  const s = section.getBoundingClientRect();
  const p = pin.getBoundingClientRect();

  if (s.bottom < stickyTop + 180) return false;

  const atSticky = p.top >= stickyTop - 24 && p.top <= stickyTop + 32;
  const sectionReady = s.top <= stickyTop + 160;

  return atSticky && sectionReady;
}

/**
 * Step highlights advance only while the how-it-works steps are pinned under the nav.
 */
export function useHowItWorksScrollHighlight(stepCount: number) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const [litCount, setLitCount] = useState(0);
  const [pinned, setPinned] = useState(false);

  const litRef = useRef(0);
  const accRef = useRef(0);
  const pinnedRef = useRef(false);
  const stickyTopRef = useRef(96);
  const lastScrollYRef = useRef(0);
  const scrollDirRef = useRef<"down" | "up">("down");
  const skipConsumeRef = useRef(false);

  litRef.current = litCount;

  useLayoutEffect(() => {
    const pin = pinRef.current;
    if (pin) stickyTopRef.current = stickyTopPx(pin);
  });

  useEffect(() => {
    if (stepCount <= 0) return;

    lastScrollYRef.current = window.scrollY;

    const bump = (dir: 1 | -1) => {
      setLitCount((c) => {
        const next = dir > 0 ? Math.min(stepCount, c + 1) : Math.max(0, c - 1);
        litRef.current = next;
        return next;
      });
    };

    const trackScrollDirection = () => {
      const y = window.scrollY;
      if (y > lastScrollYRef.current + 1) scrollDirRef.current = "down";
      else if (y < lastScrollYRef.current - 1) scrollDirRef.current = "up";
      lastScrollYRef.current = y;
    };

    const locked = () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      if (!section || !pin) return false;
      return isPinLocked(section, pin, stickyTopRef.current);
    };

    const syncPinned = (entryDir?: "down" | "up") => {
      const pin = pinRef.current;
      if (pin) stickyTopRef.current = stickyTopPx(pin);

      const isLocked = locked();
      if (isLocked && !pinnedRef.current) {
        const dir = entryDir ?? scrollDirRef.current;
        if (dir === "up") {
          setLitCount(stepCount);
          litRef.current = stepCount;
          skipConsumeRef.current = true;
        } else {
          setLitCount(0);
          litRef.current = 0;
        }
        accRef.current = 0;
      }
      if (!isLocked) accRef.current = 0;
      pinnedRef.current = isLocked;
      setPinned((prev) => (prev === isLocked ? prev : isLocked));
      return isLocked;
    };

    const consumeDelta = (delta: number, prevent: () => void) => {
      if (!locked()) return;

      if (skipConsumeRef.current) {
        skipConsumeRef.current = false;
        return;
      }

      const lit = litRef.current;
      if (delta > 0) {
        if (lit >= stepCount) {
          accRef.current = 0;
          return;
        }
        prevent();
        accRef.current += delta;
        if (accRef.current >= STEP_DELTA) {
          accRef.current = 0;
          bump(1);
        }
      } else if (delta < 0) {
        if (lit <= 0) {
          accRef.current = 0;
          return;
        }
        prevent();
        accRef.current += delta;
        if (accRef.current <= -STEP_DELTA) {
          accRef.current = 0;
          bump(-1);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      const entryDir = e.deltaY > 0 ? "down" : e.deltaY < 0 ? "up" : undefined;
      if (entryDir) scrollDirRef.current = entryDir;

      syncPinned(entryDir);
      if (!locked()) return;
      consumeDelta(e.deltaY, () => e.preventDefault());
    };

    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? 0;
      const delta = touchY - y;
      if (Math.abs(delta) < 2) return;
      touchY = y;
      const entryDir = delta > 0 ? "down" : "up";
      scrollDirRef.current = entryDir;

      syncPinned(entryDir);
      if (!locked()) return;
      consumeDelta(delta, () => e.preventDefault());
    };

    const onScroll = () => {
      trackScrollDirection();
      syncPinned();
    };

    const onResize = () => {
      const pin = pinRef.current;
      if (pin) stickyTopRef.current = stickyTopPx(pin);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [stepCount]);

  const scrollHeightVh = stepCount > 0 ? (stepCount + 1) * 100 : 0;
  const displayLitCount = pinned ? litCount : 0;

  return {
    sectionRef: sectionRef as RefObject<HTMLElement>,
    trackRef,
    pinRef,
    litCount: displayLitCount,
    scrollHeightVh,
  };
};
