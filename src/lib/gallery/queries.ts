import type { QueryClient } from "@tanstack/react-query";
import { fetchEventHub } from "./api";
import type { HubLoadResult } from "./types";

export const galleryHubQueryKey = (eventPrefix: string) => ["gallery", "hub", eventPrefix] as const;

export function galleryHubQueryOptions(eventPrefix: string) {
  return {
    queryKey: galleryHubQueryKey(eventPrefix),
    queryFn: (): Promise<HubLoadResult> => fetchEventHub(eventPrefix),
    staleTime: 120_000,
  };
}

export function primeGalleryHubCache(queryClient: QueryClient, eventPrefix: string, hub: HubLoadResult) {
  queryClient.setQueryData(galleryHubQueryKey(eventPrefix), hub);
}