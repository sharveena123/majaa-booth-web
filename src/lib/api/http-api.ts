import { getFirebaseAuth } from "@/lib/firebase/client";
import type { MajaaApi } from "./mock-api";
import type {
  AdminOverviewMetrics,
  AiConfigInput,
  AiConfigPublic,
  ApiError,
  ClaimDeviceInput,
  CloudConfigInput,
  CloudConfigPublic,
  DashboardMetrics,
  Device,
  DeviceConfigSummary,
  DevicePatch,
  ExportBundle,
  Order,
  OrderInput,
  Organization,
  ReplaceDeviceInput,
  RevenueReport,
} from "./types";

const baseUrl = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

async function idToken(): Promise<string> {
  const auth = getFirebaseAuth();
  if (!auth) throw { code: "unauthorized", message: "Firebase is not configured" } satisfies ApiError;
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw { code: "unauthorized", message: "Sign in required" } satisfies ApiError;
  return user.getIdToken();
}

/** Errors are thrown as `{ code, message }`, the same shape the mock API throws. */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await idToken()}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err) throw err;
    throw { code: "network", message: `Cannot reach the MajaaBooth API at ${baseUrl || "(VITE_API_URL not set)"}` } satisfies ApiError;
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;
  if (!res.ok) {
    const e = (data ?? {}) as Partial<ApiError>;
    throw { code: e.code ?? `http_${res.status}`, message: e.message ?? `Request failed (${res.status})` } satisfies ApiError;
  }
  return data as T;
}

const get = <T>(path: string) => request<T>("GET", path);
const enc = encodeURIComponent;

export const httpApi: MajaaApi = {
  async reset() {},

  ensureSubscriberOrganization: (input) =>
    request<Organization>("POST", "/v1/me/workspace", { name: input.name, contactEmail: input.contactEmail }),

  listOrganizations: () => get<Organization[]>("/v1/admin/organizations"),

  getOrganization: (id) => get<Organization>(`/v1/orgs/${enc(id)}`),

  async createOrganization(input) {
    const org = await request<Organization>("POST", "/v1/admin/organizations", {
      name: input.name,
      contactEmail: input.contactEmail,
      plan: input.plan,
      machineAllowance: input.machineAllowance,
    });
    return request<Organization>("PATCH", `/v1/admin/organizations/${enc(org.id)}`, {
      subscriptionStatus: input.subscriptionStatus,
      featureEntitlements: input.featureEntitlements,
    });
  },

  updateOrganization: (id, patch: Partial<Organization>) =>
    request<Organization>("PATCH", `/v1/admin/organizations/${enc(id)}`, patch),

  /** Subscriber-safe org fields (gallery share links). */
  patchOrganizationProfile: (
    orgId,
    patch: Pick<
      Organization,
      "galleryShareWebsiteUrl" | "galleryShareWhatsappUrl" | "galleryMarqueeHeaderText" | "galleryUseR2PublicLinks"
    >,
  ) =>
    request<Organization>("PATCH", `/v1/orgs/${enc(orgId)}`, patch),

  deleteOrganization: (id) => request<void>("DELETE", `/v1/admin/organizations/${enc(id)}`),

  getCloudConfig: (orgId) => get<CloudConfigPublic>(`/v1/orgs/${enc(orgId)}/cloud`),

  saveCloudConfig: (orgId, input: CloudConfigInput) =>
    request<CloudConfigPublic>("PUT", `/v1/orgs/${enc(orgId)}/cloud`, input),

  getAiConfig: (orgId) => get<AiConfigPublic>(`/v1/orgs/${enc(orgId)}/ai`),

  saveAiConfig: (orgId, input: AiConfigInput) =>
    request<AiConfigPublic>("PUT", `/v1/orgs/${enc(orgId)}/ai`, input),

  getDeviceConfig: (deviceId) => get<DeviceConfigSummary>(`/v1/admin/devices/${enc(deviceId)}/config`),

  getOrgDeviceConfig: (orgId, deviceId) =>
    get<DeviceConfigSummary>(`/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/config`),

  saveDeviceCloudConfig: (deviceId, input: CloudConfigInput) =>
    request<CloudConfigPublic>("PUT", `/v1/admin/devices/${enc(deviceId)}/cloud`, input),

  clearDeviceCloudConfig: (deviceId) => request<void>("DELETE", `/v1/admin/devices/${enc(deviceId)}/cloud`),

  saveDeviceAiConfig: (deviceId, input: AiConfigInput) =>
    request<AiConfigPublic>("PUT", `/v1/admin/devices/${enc(deviceId)}/ai`, input),

  clearDeviceAiConfig: (deviceId) => request<void>("DELETE", `/v1/admin/devices/${enc(deviceId)}/ai`),

  saveOrgDeviceCloudConfig: (orgId, deviceId, input: CloudConfigInput) =>
    request<CloudConfigPublic>("PUT", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/cloud`, input),

  clearOrgDeviceCloudConfig: (orgId, deviceId) =>
    request<void>("DELETE", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/cloud`),

  saveOrgDeviceAiConfig: (orgId, deviceId, input: AiConfigInput) =>
    request<AiConfigPublic>("PUT", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/ai`, input),

  clearOrgDeviceAiConfig: (orgId, deviceId) =>
    request<void>("DELETE", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/ai`),

  generateDeviceManualSyncKey: (deviceId) =>
    request<import("./types").ManualSyncKeyIssue>("POST", `/v1/admin/devices/${enc(deviceId)}/manual-sync-key`),

  listDevices: () => get<Device[]>("/v1/admin/devices"),

  listDevicesForOrg: (orgId) => get<Device[]>(`/v1/orgs/${enc(orgId)}/devices`),

  getDevice: (id) => get<Device>(`/v1/devices/${enc(id)}`),

  claimDevice: (input: ClaimDeviceInput) =>
    request<Device>("POST", "/v1/admin/devices/claim", {
      code: input.code,
      organizationId: input.organizationId || null,
      label: input.label || null,
      linkedEmail: input.linkedEmail || null,
    }),

  updateDevice: (id, patch: DevicePatch) => request<Device>("PATCH", `/v1/admin/devices/${enc(id)}`, patch),

  updateOrgDevice: (orgId, deviceId, patch: Pick<DevicePatch, "name">) =>
    request<Device>("PATCH", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}`, patch),

  replaceOrgDevice: (orgId, deviceId, input: ReplaceDeviceInput) =>
    request<Device>("POST", `/v1/orgs/${enc(orgId)}/devices/${enc(deviceId)}/replace`, input),

  replaceDevice: (id, input: ReplaceDeviceInput) =>
    request<Device>("POST", `/v1/admin/devices/${enc(id)}/replace`, input),

  deleteDevice: (id) => request<void>("DELETE", `/v1/admin/devices/${enc(id)}`),

  listOrders: (orgId) => get<Order[]>(`/v1/orgs/${enc(orgId)}/orders`),

  getOrder: (orgId, id) => get<Order>(`/v1/orgs/${enc(orgId)}/orders/${enc(id)}`),

  createOrder: (orgId, input: OrderInput) => request<Order>("POST", `/v1/orgs/${enc(orgId)}/orders`, input),

  updateOrder: (orgId, id, input: Partial<OrderInput>) =>
    request<Order>("PATCH", `/v1/orgs/${enc(orgId)}/orders/${enc(id)}`, input),

  deleteOrder: (orgId, id) => request<void>("DELETE", `/v1/orgs/${enc(orgId)}/orders/${enc(id)}`),

  getDashboardMetrics: (orgId) => get<DashboardMetrics>(`/v1/orgs/${enc(orgId)}/dashboard`),


  getRevenueReport(orgId, from?: string, to?: string) {
    const q = new URLSearchParams();
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    const qs = q.toString();
    return get<RevenueReport>(`/v1/orgs/${enc(orgId)}/revenue${qs ? `?${qs}` : ""}`);
  },

  getAdminOverview: () => get<AdminOverviewMetrics>("/v1/admin/overview"),

  fetchMe: () => get<import("./types").MeProfile>("/v1/me"),

  searchPlatformUsers: (q: string) =>
    get<{ users: import("./types").PlatformUserSearchHit[] }>(
      `/v1/admin/platform-users/search?q=${enc(q.trim())}`,
    ),

  listSuperadmins: () =>
    get<{ granted: import("./types").SuperadminGrant[]; bootstrap: import("./types").BootstrapSuperadmin[] }>(
      "/v1/admin/superadmins",
    ),

  grantSuperadmin: (input: { email: string; firebaseUid?: string | null }) =>
    request<import("./types").SuperadminGrant>("POST", "/v1/admin/superadmins", input),

  revokeSuperadmin: (grantId: string) => request<void>("DELETE", `/v1/admin/superadmins/${enc(grantId)}`),

  exportSubscriberData: (orgId) => get<ExportBundle>(`/v1/orgs/${enc(orgId)}/export`),
};
