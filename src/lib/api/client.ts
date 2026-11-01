import { isSeededMockData } from "./mock-store";
import type { MajaaApi } from "./mock-api";
import { mockApi } from "./mock-api";
import { httpApi } from "./http-api";

export const apiBaseUrl = (import.meta.env.VITE_API_URL ?? "").trim();

/** Real control API when VITE_USE_MOCK_API=false and VITE_API_URL is set; otherwise the in-browser mock. */
export const isRealApi = import.meta.env.VITE_USE_MOCK_API === "false" && apiBaseUrl !== "";

export const api: MajaaApi = isRealApi ? httpApi : mockApi;

/** True when Snap Studio seed data is active (development demos). */
export const isMockApi = isSeededMockData();

/** Poll booth-reported stats (AI photo counts, connectivity) on the real control API. */
export const boothMetricsRefetchMs: false | number = isRealApi ? 30_000 : false;
