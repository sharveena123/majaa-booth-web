import { useSyncExternalStore } from "react";

const DESKTOP_QUERY = "(min-width: 1024px)";
const MD_UP_QUERY = "(min-width: 768px)";

function subscribeMediaQuery(query: string, onChange: () => void) {
  const mq = window.matchMedia(query);
  const handler = () => onChange();
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}

function createMediaQueryHook(query: string, serverMatches: boolean) {
  return function useMediaQuery(): boolean {
    return useSyncExternalStore(
      (onChange) => subscribeMediaQuery(query, onChange),
      () => window.matchMedia(query).matches,
      () => serverMatches,
    );
  };
}

/** SSR assumes mobile layout first (lighter HTML, matches most phone hydrations). */
export const useIsDesktop = createMediaQueryHook(DESKTOP_QUERY, false);

/** Tailwind `md` — tablet and up (hero split layout, etc.). */
export const useIsMdUp = createMediaQueryHook(MD_UP_QUERY, false);

export function useIsMobileDashboard() {
  return !useIsDesktop();
}
