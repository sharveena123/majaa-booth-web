import { boothMetricsRefetchMs } from "@/lib/api/client";
import { useIsMobileDashboard } from "@/hooks/use-media-query";

/** Slower polling on mobile to reduce network + re-render churn. */
export function useBoothMetricsRefetch(): false | number {
  const isMobile = useIsMobileDashboard();
  if (boothMetricsRefetchMs === false) return false;
  return isMobile ? boothMetricsRefetchMs * 3 : boothMetricsRefetchMs;
}
