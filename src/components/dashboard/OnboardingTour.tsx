import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useIsMobileDashboard } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

type Rect = { top: number; left: number; width: number; height: number };

function hasMeasurableBox(el: HTMLElement): boolean {
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function isTourTargetVisible(el: HTMLElement): boolean {
  if (!hasMeasurableBox(el)) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

function isInOpenNavSheet(el: HTMLElement): boolean {
  return !!el.closest('[data-dashboard-nav-sheet][data-state="open"]');
}

function isNavTourTarget(targetId: string): boolean {
  return targetId.startsWith("nav-") && targetId !== "nav-menu-mobile";
}

/** Nav link must sit in the open mobile sheet and be mostly on-screen (not slid off-left). */
function isMobileNavTargetUsable(el: HTMLElement): boolean {
  if (!isInOpenNavSheet(el) || !hasMeasurableBox(el)) return false;
  const r = el.getBoundingClientRect();
  return r.left >= -2 && r.right <= window.innerWidth + 2 && r.width >= 24;
}

function findVisibleTourTarget(targetId: string, preferMobileSheet: boolean): HTMLElement | null {
  const navTarget = isNavTourTarget(targetId);

  if (preferMobileSheet && navTarget) {
    const openSheet = document.querySelector<HTMLElement>('[data-dashboard-nav-sheet][data-state="open"]');
    if (!openSheet) return null;
    const inSheet =
      openSheet.querySelector<HTMLElement>(`#${CSS.escape(targetId)}`) ??
      openSheet.querySelector<HTMLElement>(`[data-tour="${targetId}"]`);
    if (inSheet && isMobileNavTargetUsable(inSheet)) return inSheet;
    return null;
  }

  const byId = document.getElementById(targetId);
  if (byId instanceof HTMLElement && hasMeasurableBox(byId) && isTourTargetVisible(byId)) {
    return byId;
  }

  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${targetId}"]`);
  const measurable = [...nodes].filter(hasMeasurableBox);

  const inOpenSheet = measurable.filter(isInOpenNavSheet);
  if (inOpenSheet.length) return inOpenSheet[0];

  const desktopAside = document.querySelector<HTMLElement>("aside[data-dashboard-sidebar]");
  if (desktopAside && getComputedStyle(desktopAside).display !== "none") {
    const inAside = measurable.find((el) => desktopAside.contains(el));
    if (inAside) return inAside;
  }

  for (const el of measurable) {
    if (isTourTargetVisible(el)) return el;
  }
  return measurable[0] ?? null;
}

function measureTarget(targetId: string, preferMobileSheet: boolean): Rect | null {
  const el = findVisibleTourTarget(targetId, preferMobileSheet);
  if (!el) return null;
  if (isNavTourTarget(targetId)) {
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  } else {
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const r = el.getBoundingClientRect();
  if (preferMobileSheet && isNavTourTarget(targetId) && !isMobileNavTargetUsable(el)) {
    return null;
  }
  const pad = 6;
  return {
    top: r.top - pad,
    left: r.left - pad,
    width: r.width + pad * 2,
    height: r.height + pad * 2,
  };
}

function TourTooltip({
  rect,
  placement,
  stepIndex,
  totalSteps,
  title,
  body,
  onBack,
  onNext,
  onDismiss,
  isLast,
  canBack,
  mobile,
}: {
  rect: Rect;
  placement: "right" | "bottom";
  mobile?: boolean;
  stepIndex: number;
  totalSteps: number;
  title: string;
  body: string;
  onBack: () => void;
  onNext: () => void;
  onDismiss: () => void;
  isLast: boolean;
  canBack: boolean;
}) {
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [arrow, setArrow] = useState<"left" | "top">("left");

  useLayoutEffect(() => {
    const cardW = 320;
    const cardH = 220;
    const gap = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = 0;
    let left = 0;
    let arrowSide: "left" | "top" = placement === "right" ? "left" : "top";

    if (placement === "right" && rect.left + rect.width + gap + cardW < vw - 12) {
      left = rect.left + rect.width + gap;
      top = rect.top + rect.height / 2 - cardH / 2;
      arrowSide = "left";
    } else if (rect.top + rect.height + gap + cardH < vh - 12) {
      left = rect.left + rect.width / 2 - cardW / 2;
      top = rect.top + rect.height + gap;
      arrowSide = "top";
    } else {
      left = Math.min(vw - cardW - 12, rect.left + rect.width + gap);
      top = Math.max(12, rect.top + rect.height / 2 - cardH / 2);
      arrowSide = "left";
    }

    top = Math.max(12, Math.min(vh - cardH - 12, top));
    left = Math.max(12, Math.min(vw - cardW - 12, left));
    setPos({ top, left });
    setArrow(arrowSide);
  }, [rect, placement]);

  const card = mobile ? (
    <div
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[210] border-t border-primary/30 bg-deep p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-glow-lg"
      role="dialog"
      aria-labelledby="tour-title"
    >
      {cardInner(false)}
    </div>
  ) : (
    <div
      className="pointer-events-auto fixed z-[210] w-[min(320px,calc(100vw-24px))] rounded-2xl border border-primary/30 bg-deep p-4 shadow-glow-lg"
      style={{ top: pos.top, left: pos.left }}
      role="dialog"
      aria-labelledby="tour-title"
    >
      {arrow === "left" && (
        <span
          className="absolute left-0 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-b border-l border-primary/30 bg-deep"
          aria-hidden
        />
      )}
      {arrow === "top" && (
        <span
          className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-l border-t border-primary/30 bg-deep"
          aria-hidden
        />
      )}
      {cardInner(true)}
    </div>
  );

  function cardInner(showHint: boolean) {
    return (
      <>
      <div className="mb-1 flex items-center gap-2 text-primary-glow">
        <Sparkles className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-wider">
          Step {stepIndex + 1} of {totalSteps}
        </span>
      </div>
      <h3 id="tour-title" className="text-base font-semibold">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {showHint && (
        <p className="mt-2 text-xs text-primary-glow/90">
          {mobile ? "Tap this in the menu when you are ready." : "Use this item in the sidebar when you are ready."}
        </p>
      )}
      {!showHint && mobile && (
        <p className="mt-2 text-xs text-primary-glow/90">Highlighted in the menu above — tap Next when ready.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
          Skip tour
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={!canBack} onClick={onBack}>
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <Button type="button" size="sm" onClick={onNext}>
            {isLast ? "Done" : "Next"}
            {!isLast && <ChevronRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      </>
    );
  }

  return card;
}

function AnchoredTourStep({
  targetId,
  placement,
  stepIndex,
  totalSteps,
  title,
  body,
  onBack,
  onNext,
  onDismiss,
  isLast,
  canBack,
  mobile,
}: {
  targetId: string;
  placement: "right" | "bottom";
  mobile?: boolean;
  stepIndex: number;
  totalSteps: number;
  title: string;
  body: string;
  onBack: () => void;
  onNext: () => void;
  onDismiss: () => void;
  isLast: boolean;
  canBack: boolean;
}) {
  const [rect, setRect] = useState<Rect | null>(null);

  const update = useCallback(() => {
    const measured = measureTarget(targetId, !!mobile);
    if (measured) setRect(measured);
  }, [mobile, targetId]);

  useLayoutEffect(() => {
    setRect(null);
    const needsNavSheet =
      mobile && targetId.startsWith("nav-") && targetId !== "nav-menu-mobile";
    if (needsNavSheet) {
      window.dispatchEvent(new Event("majaa-tour-open-nav"));
    }
    update();
    const delays = needsNavSheet ? [50, 120, 220, 380, 560, 780, 1000, 1300] : [80, 200];
    const timers = delays.map((ms) => window.setTimeout(update, ms));
    const onNavReady = () => update();
    window.addEventListener("majaa-tour-nav-ready", onNavReady);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("majaa-tour-nav-ready", onNavReady);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [mobile, targetId, update]);

  if (!rect) {
    return createPortal(
      <div className="pointer-events-auto fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-black/65 p-4">
        <p className="text-sm text-muted-foreground">Finding this step…</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
            Skip tour
          </Button>
          <Button type="button" size="sm" onClick={onNext}>
            Continue
          </Button>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <>
      <div
        className={cn(
          "fixed inset-0 z-[200] bg-black/50",
          mobile && isNavTourTarget(targetId) && "max-lg:left-[min(18rem,75vw)]",
        )}
        aria-hidden
        onClick={onDismiss}
      />
      <div
        className={cn(
          "pointer-events-none fixed rounded-xl ring-2 ring-primary-glow transition-[top,left,width,height] duration-300",
          mobile ? "z-[215]" : "z-[205]",
          /* Mobile menu steps: dim only the main pane (see backdrop left offset). A full-screen box-shadow here grays out sibling nav links and looks “disabled”. */
          mobile && isNavTourTarget(targetId)
            ? "bg-primary/15"
            : "shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]",
        )}
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        }}
      />
      <TourTooltip
        rect={rect}
        placement={placement}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        title={title}
        body={body}
        onBack={onBack}
        onNext={onNext}
        onDismiss={onDismiss}
        isLast={isLast}
        canBack={canBack}
        mobile={mobile}
      />
    </>,
    document.body,
  );
}

export function OnboardingTour({ userId }: { userId: string | undefined }) {
  const navigate = useNavigate();
  const isMobile = useIsMobileDashboard();
  const { open, step, stepIndex, steps, isLast, isWelcome, next, back, dismiss } = useOnboarding(userId);

  useEffect(() => {
    if (!open || isWelcome) return;
    if (!step.target?.startsWith("nav-")) return;
    const onDashboard =
      window.location.pathname === "/dashboard" ||
      window.location.pathname.startsWith("/dashboard/");
    if (!onDashboard) {
      navigate({ to: "/dashboard" });
    }
  }, [open, isWelcome, step.target, navigate]);

  useEffect(() => {
    if (!open) {
      window.dispatchEvent(new Event("majaa-tour-end"));
      return;
    }
    if (!isWelcome) {
      window.dispatchEvent(new Event("majaa-tour-interactive"));
    }
  }, [open, isWelcome]);

  if (!open) return null;

  if (isWelcome) {
    return (
      <Dialog
        open
        onOpenChange={(next) => {
          if (!next) dismiss();
        }}
      >
        <DialogContent className="border-border bg-deep sm:max-w-md">
          <DialogHeader>
            <div className="mb-1 flex items-center gap-2 text-primary-glow">
              <Sparkles className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Step {stepIndex + 1} of {steps.length}
              </span>
            </div>
            <DialogTitle>{step.title}</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">{step.body}</DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            {isMobile
              ? "Next, we will walk through the menu — where to tap for each area."
              : "Next, we will walk through the sidebar — where to click for each area."}
          </p>
          <DialogFooter className="flex-row gap-2 sm:justify-between">
            <Button type="button" variant="ghost" size="sm" onClick={dismiss}>
              Skip tour
            </Button>
            <Button type="button" size="sm" onClick={next}>
              Show me around
              <ChevronRight className="h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (!step.target) return null;

  return (
    <AnchoredTourStep
      targetId={step.target}
      placement={isMobile ? "bottom" : (step.placement ?? "right")}
      stepIndex={stepIndex}
      totalSteps={steps.length}
      title={step.title}
      body={step.body}
      onBack={back}
      onNext={next}
      onDismiss={dismiss}
      isLast={isLast}
      canBack={stepIndex > 0}
      mobile={isMobile}
    />
  );
}
