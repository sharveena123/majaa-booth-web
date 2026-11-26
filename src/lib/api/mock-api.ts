import { addMonths, format, isAfter, parseISO, startOfMonth } from "date-fns";
import type {
  AdminOverviewMetrics,
  AiConfigInput,
  AiConfigPublic,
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
import {
  activeOrders,
  deviceConnectivity,
  getMockDb,
  resetMockDb,
  saveWorkspaceDb,
  revenueEligibleOrders,
  sumBooked,
  sumCompletedRevenue,
  sumDeposits,
  sumOutstanding,
} from "./mock-store";

function delay(ms = 120): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function notFound(message: string): never {
  throw { code: "NOT_FOUND", message };
}

function badRequest(message: string): never {
  throw { code: "BAD_REQUEST", message };
}

function assertOrgAccess(orgId: string, resourceOrgId: string): void {
  if (orgId !== resourceOrgId) notFound("Resource not found");
}

function mockAiPublic(input: AiConfigInput): AiConfigPublic {
  const tail = (v: string) => (v.length <= 4 ? "••••" : `••••${v.slice(-4)}`);
  return {
    configured: true,
    accountIdHint: tail(input.accountId.trim()),
    ...(input.apiToken ? { tokenHint: tail(input.apiToken.trim()) } : {}),
    updatedAt: new Date().toISOString(),
  };
}

export const mockApi = {
  async reset(): Promise<void> {
    resetMockDb();
  },

  async ensureSubscriberOrganization(input: {
    orgId: string;
    name: string;
    contactEmail: string;
  }): Promise<Organization> {
    await delay();
    const db = getMockDb();
    const existing = db.organizations.find((o) => o.id === input.orgId);
    if (existing) return existing;
    const org: Organization = {
      id: input.orgId,
      name: input.name,
      contactEmail: input.contactEmail,
      plan: "starter",
      machineAllowance: 2,
      subscriptionStatus: "trialing",
      createdAt: new Date().toISOString(),
      featureEntitlements: { photo: true, video: true, lenticular: false, aiPhotobooth: false },
    };
    db.organizations.push(org);
    db.cloudByOrg[input.orgId] = { configured: false };
    saveWorkspaceDb();
    return org;
  },

  // Organizations
  async listOrganizations(): Promise<Organization[]> {
    await delay();
    return getMockDb().organizations;
  },

  async getOrganization(id: string): Promise<Organization> {
    await delay();
    const existing = getMockDb().organizations.find((o) => o.id === id);
    if (existing) return existing;
    return mockApi.ensureSubscriberOrganization({
      orgId: id,
      name: "My business",
      contactEmail: "owner@local",
    });
  },

  async createOrganization(input: Omit<Organization, "id" | "createdAt">): Promise<Organization> {
    await delay();
    const org: Organization = {
      ...input,
      id: `org-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    getMockDb().organizations.push(org);
    getMockDb().cloudByOrg[org.id] = { configured: false };
    saveWorkspaceDb();
    return org;
  },

  async updateOrganization(id: string, patch: Partial<Organization>): Promise<Organization> {
    await delay();
    const db = getMockDb();
    const idx = db.organizations.findIndex((o) => o.id === id);
    if (idx < 0) notFound("Organization not found");
    db.organizations[idx] = { ...db.organizations[idx], ...patch, id };
    saveWorkspaceDb();
    return db.organizations[idx];
  },

  async patchOrganizationProfile(
    orgId: string,
    patch: Pick<
      Organization,
      "galleryShareWebsiteUrl" | "galleryShareWhatsappUrl" | "galleryMarqueeHeaderText" | "galleryUseR2PublicLinks"
    >,
  ): Promise<Organization> {
    return mockApi.updateOrganization(orgId, patch);
  },

  async deleteOrganization(id: string): Promise<void> {
    await delay();
    const db = getMockDb();
    const idx = db.organizations.findIndex((o) => o.id === id);
    if (idx < 0) notFound("Organization not found");
    db.organizations.splice(idx, 1);
    delete db.cloudByOrg[id];
    if (db.aiByOrg) delete db.aiByOrg[id];
    for (const d of db.devices) {
      if (d.organizationId === id) d.organizationId = "";
    }
    saveWorkspaceDb();
  },

  async getCloudConfig(orgId: string): Promise<CloudConfigPublic> {
    await delay();
    return getMockDb().cloudByOrg[orgId] ?? { configured: false };
  },

  async saveCloudConfig(orgId: string, _input: CloudConfigInput): Promise<CloudConfigPublic> {
    await delay();
    if (!getMockDb().organizations.some((o) => o.id === orgId)) notFound("Organization not found");
    const saved: CloudConfigPublic = {
      configured: true,
      bucketName: _input.bucketName,
      publicGalleryDomain: _input.publicGalleryDomain,
      endpointHint: _input.accountOrEndpoint.replace(/.(?=.{4})/g, "•"),
      updatedAt: new Date().toISOString(),
    };
    getMockDb().cloudByOrg[orgId] = saved;
    saveWorkspaceDb();
    return saved;
  },

  async getAiConfig(orgId: string): Promise<AiConfigPublic> {
    await delay();
    return getMockDb().aiByOrg?.[orgId] ?? { configured: false };
  },

  async saveAiConfig(orgId: string, input: AiConfigInput): Promise<AiConfigPublic> {
    await delay();
    const db = getMockDb();
    if (!db.organizations.some((o) => o.id === orgId)) notFound("Organization not found");
    const saved = mockAiPublic(input);
    db.aiByOrg = { ...db.aiByOrg, [orgId]: saved };
    saveWorkspaceDb();
    return saved;
  },

  async getOrgDeviceConfig(orgId: string, deviceId: string): Promise<DeviceConfigSummary> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    assertOrgAccess(orgId, device.organizationId);
    return mockApi.getDeviceConfig(deviceId);
  },

  async saveOrgDeviceCloudConfig(orgId: string, deviceId: string, input: CloudConfigInput): Promise<CloudConfigPublic> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    assertOrgAccess(orgId, device.organizationId);
    return mockApi.saveDeviceCloudConfig(deviceId, input);
  },

  async clearOrgDeviceCloudConfig(orgId: string, deviceId: string): Promise<void> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    assertOrgAccess(orgId, device.organizationId);
    return mockApi.clearDeviceCloudConfig(deviceId);
  },

  async saveOrgDeviceAiConfig(orgId: string, deviceId: string, input: AiConfigInput): Promise<AiConfigPublic> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    assertOrgAccess(orgId, device.organizationId);
    return mockApi.saveDeviceAiConfig(deviceId, input);
  },

  async clearOrgDeviceAiConfig(orgId: string, deviceId: string): Promise<void> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    assertOrgAccess(orgId, device.organizationId);
    return mockApi.clearDeviceAiConfig(deviceId);
  },

  async getDeviceConfig(deviceId: string): Promise<DeviceConfigSummary> {
    await delay();
    const db = getMockDb();
    const device = db.devices.find((d) => d.id === deviceId);
    if (!device) notFound("Device not found");
    const devCloud = db.cloudByDevice?.[deviceId];
    const orgCloud = db.cloudByOrg[device.organizationId];
    const devAi = db.aiByDevice?.[deviceId];
    const orgAi = db.aiByOrg?.[device.organizationId];
    const sync = db.manualSyncByDevice?.[deviceId];
    return {
      cloud: devCloud
        ? { ...devCloud, source: "device" }
        : orgCloud?.configured
          ? { ...orgCloud, source: "organization" }
          : { configured: false, source: "none" },
      ai: devAi ? { ...devAi, source: "device" } : orgAi?.configured ? { ...orgAi, source: "organization" } : { configured: false, source: "none" },
      manualSyncKey: sync ?? { hasPendingKey: false, keyCreatedAt: null, keyRedeemedAt: null },
    };
  },

  async generateDeviceManualSyncKey(deviceId: string) {
    await delay();
    const db = getMockDb();
    const summary = await mockApi.getDeviceConfig(deviceId);
    if (!summary.cloud.configured && !summary.ai.configured) {
      throw { message: "Save cloud or Workers AI configuration first" };
    }
    const licenseKey = "MOCK-1234-5678-9ABC";
    const createdAt = new Date().toISOString();
    db.manualSyncByDevice = {
      ...db.manualSyncByDevice,
      [deviceId]: { hasPendingKey: true, keyCreatedAt: createdAt, keyRedeemedAt: null },
    };
    saveWorkspaceDb();
    return { licenseKey, createdAt };
  },

  async saveDeviceCloudConfig(deviceId: string, input: CloudConfigInput): Promise<CloudConfigPublic> {
    await delay();
    const db = getMockDb();
    const saved: CloudConfigPublic = {
      configured: true,
      bucketName: input.bucketName,
      publicGalleryDomain: input.publicGalleryDomain,
      endpointHint: input.accountOrEndpoint.replace(/.(?=.{4})/g, "•"),
      updatedAt: new Date().toISOString(),
    };
    db.cloudByDevice = { ...db.cloudByDevice, [deviceId]: saved };
    saveWorkspaceDb();
    return saved;
  },

  async clearDeviceCloudConfig(deviceId: string): Promise<void> {
    await delay();
    const db = getMockDb();
    if (db.cloudByDevice) delete db.cloudByDevice[deviceId];
    saveWorkspaceDb();
  },

  async saveDeviceAiConfig(deviceId: string, input: AiConfigInput): Promise<AiConfigPublic> {
    await delay();
    const db = getMockDb();
    const saved = mockAiPublic(input);
    db.aiByDevice = { ...db.aiByDevice, [deviceId]: saved };
    saveWorkspaceDb();
    return saved;
  },

  async clearDeviceAiConfig(deviceId: string): Promise<void> {
    await delay();
    const db = getMockDb();
    if (db.aiByDevice) delete db.aiByDevice[deviceId];
    saveWorkspaceDb();
  },

  // Devices
  async listDevices(): Promise<Device[]> {
    await delay();
    return getMockDb().devices.filter((d) => d.licenseStatus !== "revoked");
  },

  async listDevicesForOrg(orgId: string): Promise<Device[]> {
    await delay();
    return getMockDb().devices.filter((d) => d.organizationId === orgId && d.licenseStatus !== "revoked");
  },

  async getDevice(id: string): Promise<Device> {
    await delay();
    const device = getMockDb().devices.find((d) => d.id === id && d.licenseStatus !== "revoked");
    if (!device) notFound("Device not found");
    return device;
  },

  async claimDevice(input: ClaimDeviceInput): Promise<Device> {
    await delay();
    if (!/^\d{6}$/.test(input.code)) badRequest("Pairing code must be exactly six digits");
    const db = getMockDb();
    const orgId = input.organizationId?.trim() || "";
    if (orgId && !db.organizations.some((o) => o.id === orgId)) badRequest("Invalid organization");
    const codeEntry = db.pairingCodes[input.code];
    if (!codeEntry || isAfter(new Date(), parseISO(codeEntry.expiresAt))) {
      badRequest("Invalid or expired pairing code");
    }
    const existing = db.devices.find((d) => d.pairingCode === input.code && d.licenseStatus === "active");
    if (existing) {
      if (orgId) existing.organizationId = orgId;
      if (input.label) existing.name = input.label;
      if (input.linkedEmail) existing.linkedEmail = input.linkedEmail.trim().toLowerCase();
      delete existing.pairingCode;
      delete db.pairingCodes[input.code];
      saveWorkspaceDb();
      return existing;
    }
    const device: Device = {
      id: `dev-${crypto.randomUUID().slice(0, 8)}`,
      name: input.label ?? `New Booth · ${input.code.slice(-3)}`,
      organizationId: orgId,
      locked: false,
      features: { photo: true, video: true, lenticular: false, aiPhotobooth: false },
      aiPhotosGenerated: 0,
      lastOnlineAt: new Date().toISOString(),
      licenseStatus: "active",
      recentActivity: [{ at: new Date().toISOString(), message: "Device linked" }],
    };
    db.devices.push(device);
    delete db.pairingCodes[input.code];
    saveWorkspaceDb();
    return device;
  },

  async updateOrgDevice(orgId: string, deviceId: string, patch: Pick<DevicePatch, "name">): Promise<Device> {
    await delay();
    const db = getMockDb();
    const current = db.devices.find((d) => d.id === deviceId);
    if (!current) notFound("Device not found");
    assertOrgAccess(orgId, current.organizationId);
    if (patch.name !== undefined) {
      if (!patch.name.trim()) badRequest("name cannot be empty");
      current.name = patch.name.trim().slice(0, 80);
    }
    saveWorkspaceDb();
    return current;
  },

  async replaceOrgDevice(orgId: string, deviceId: string, input: ReplaceDeviceInput): Promise<Device> {
    await delay();
    const db = getMockDb();
    const current = db.devices.find((d) => d.id === deviceId);
    if (!current) notFound("Device not found");
    assertOrgAccess(orgId, current.organizationId);
    return mockApi.replaceDevice(deviceId, input);
  },

  async updateDevice(id: string, patch: DevicePatch): Promise<Device> {
    await delay();
    const db = getMockDb();
    const current = db.devices.find((d) => d.id === id);
    if (!current) notFound("Device not found");
    const {
      features,
      linkedEmail,
      organizationId,
      isController,
      forceCompressionMode,
      forceGalleryR2PublicLinks,
      manageCloudAutoDelete,
      cloudAutoDeleteEnabled,
      cloudAutoDeleteAfterDays,
      ...rest
    } = patch;
    Object.assign(current, rest);
    if (isController !== undefined) current.isController = isController;
    if (forceCompressionMode !== undefined) current.forceCompressionMode = forceCompressionMode;
    if (forceGalleryR2PublicLinks !== undefined) current.forceGalleryR2PublicLinks = forceGalleryR2PublicLinks;
    if (manageCloudAutoDelete !== undefined) current.manageCloudAutoDelete = manageCloudAutoDelete;
    if (cloudAutoDeleteEnabled !== undefined) current.cloudAutoDeleteEnabled = cloudAutoDeleteEnabled;
    if (cloudAutoDeleteAfterDays !== undefined) current.cloudAutoDeleteAfterDays = cloudAutoDeleteAfterDays;
    if (organizationId !== undefined) {
      const next = organizationId?.trim() || "";
      if (next && !db.organizations.some((o) => o.id === next)) badRequest("Invalid organization");
      current.organizationId = next;
    }
    const org = db.organizations.find((o) => o.id === current.organizationId);
    if (features !== undefined) {
      current.features = features ?? { ...(org?.featureEntitlements ?? current.features) };
      current.featuresInherited = features === null;
    }
    if (linkedEmail !== undefined) current.linkedEmail = linkedEmail?.trim().toLowerCase() || null;
    saveWorkspaceDb();
    return current;
  },

  async replaceDevice(id: string, input: ReplaceDeviceInput): Promise<Device> {
    await delay();
    if (!/^\d{6}$/.test(input.newCode)) badRequest("Replacement code must be exactly six digits");
    const db = getMockDb();
    const old = db.devices.find((d) => d.id === id);
    if (!old) notFound("Device not found");
    const codeEntry = db.pairingCodes[input.newCode];
    if (!codeEntry) badRequest("Invalid or expired pairing code");
    old.licenseStatus = "replaced";
    const replacement: Device = {
      id: `dev-${crypto.randomUUID().slice(0, 8)}`,
      name: `${old.name} (Replacement)`,
      organizationId: old.organizationId,
      locked: old.locked,
      features: { ...old.features },
      aiPhotosGenerated: old.aiPhotosGenerated,
      lastOnlineAt: new Date().toISOString(),
      licenseStatus: "active",
      recentActivity: [
        { at: new Date().toISOString(), message: `Replaced device ${old.id}` },
        ...old.recentActivity,
      ],
    };
    db.devices.push(replacement);
    delete db.pairingCodes[input.newCode];
    saveWorkspaceDb();
    return replacement;
  },

  async deleteDevice(id: string): Promise<void> {
    await delay();
    const db = getMockDb();
    const device = db.devices.find((d) => d.id === id);
    if (!device) notFound("Device not found");
    device.licenseStatus = "revoked";
    saveWorkspaceDb();
  },

  // Orders
  async listOrders(orgId: string): Promise<Order[]> {
    await delay();
    return getMockDb().orders.filter((o) => o.organizationId === orgId);
  },

  async getOrder(orgId: string, id: string): Promise<Order> {
    await delay();
    const order = getMockDb().orders.find((o) => o.id === id);
    if (!order) notFound("Order not found");
    assertOrgAccess(orgId, order.organizationId);
    return order;
  },

  async createOrder(orgId: string, input: OrderInput): Promise<Order> {
    await delay();
    const ts = new Date().toISOString();
    const order: Order = {
      ...input,
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: orgId,
      createdAt: ts,
      updatedAt: ts,
    };
    getMockDb().orders.push(order);
    saveWorkspaceDb();
    return order;
  },

  async updateOrder(orgId: string, id: string, input: Partial<OrderInput>): Promise<Order> {
    await delay();
    const db = getMockDb();
    const idx = db.orders.findIndex((o) => o.id === id);
    if (idx < 0) notFound("Order not found");
    assertOrgAccess(orgId, db.orders[idx].organizationId);
    db.orders[idx] = { ...db.orders[idx], ...input, updatedAt: new Date().toISOString() };
    saveWorkspaceDb();
    return db.orders[idx];
  },

  async deleteOrder(orgId: string, id: string): Promise<void> {
    await delay();
    const db = getMockDb();
    const idx = db.orders.findIndex((o) => o.id === id);
    if (idx < 0) notFound("Order not found");
    assertOrgAccess(orgId, db.orders[idx].organizationId);
    db.orders.splice(idx, 1);
    saveWorkspaceDb();
  },

  async getDashboardMetrics(orgId: string): Promise<DashboardMetrics> {
    await delay();
    const orders = getMockDb().orders.filter((o) => o.organizationId === orgId);
    const devices = getMockDb().devices.filter((d) => d.organizationId === orgId && d.licenseStatus === "active");
    const eligible = revenueEligibleOrders(orders);
    const now = new Date();
    const upcoming = activeOrders(orders).filter(
      (o) => isAfter(parseISO(o.eventDate), now) && o.status !== "completed",
    );

    const months = Array.from({ length: 6 }, (_, i) => startOfMonth(addMonths(now, i - 5)));
    const revenueSeries = months.map((m) => {
      const label = format(m, "MMM yy");
      const booked = eligible
        .filter((o) => format(parseISO(o.eventDate), "yyyy-MM") === format(m, "yyyy-MM"))
        .reduce((s, o) => s + o.totalPrice, 0);
      const collected = eligible
        .filter((o) => format(parseISO(o.eventDate), "yyyy-MM") === format(m, "yyyy-MM"))
        .reduce((s, o) => s + o.deposit, 0);
      return { month: label, booked, collected };
    });

    return {
      totalMachines: devices.length,
      onlineMachines: devices.filter((d) => deviceConnectivity(d.lastOnlineAt) === "online").length,
      upcomingEvents: upcoming.length,
      bookedRevenue: sumBooked(orders),
      depositsCollected: sumDeposits(orders),
      outstandingBalances: sumOutstanding(orders),
      aiPhotosGenerated: devices.reduce((s, d) => s + d.aiPhotosGenerated, 0),
      revenueSeries,
      recentOrders: [...orders].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
      upcomingEventsList: upcoming.sort((a, b) => a.eventDate.localeCompare(b.eventDate)).slice(0, 5),
      machineSummaries: devices.map((d) => ({
        id: d.id,
        name: d.name,
        connectivity: deviceConnectivity(d.lastOnlineAt),
        locked: d.locked,
        aiPhotosGenerated: d.aiPhotosGenerated,
        lastOnlineAt: d.lastOnlineAt,
      })),
    };
  },

  async getRevenueReport(orgId: string, from?: string, to?: string): Promise<RevenueReport> {
    await delay();
    let orders = getMockDb().orders.filter((o) => o.organizationId === orgId);
    orders = revenueEligibleOrders(orders);
    if (from) orders = orders.filter((o) => o.eventDate >= from);
    if (to) orders = orders.filter((o) => o.eventDate <= to);

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => startOfMonth(addMonths(now, i - 5)));
    const monthlySeries = months.map((m) => ({
      month: format(m, "MMM yy"),
      amount: orders
        .filter((o) => format(parseISO(o.eventDate), "yyyy-MM") === format(m, "yyyy-MM"))
        .reduce((s, o) => s + o.totalPrice, 0),
    }));

    return {
      totalBookedValue: orders.reduce((s, o) => s + o.totalPrice, 0),
      depositsCollected: orders.reduce((s, o) => s + o.deposit, 0),
      outstandingBalances: orders.reduce((s, o) => s + Math.max(0, o.totalPrice - o.deposit), 0),
      completedEventRevenue: sumCompletedRevenue(orders),
      monthlySeries,
      orders: [...orders].sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
    };
  },

  async fetchMe() {
    await delay();
    return {
      uid: "mock",
      email: "demo@snapstudio.my",
      emailVerified: true,
      role: "subscriber" as const,
    };
  },

  async searchPlatformUsers(q: string) {
    await delay();
    const needle = q.trim().toLowerCase();
    const hits = [
      { firebaseUid: "uid-demo-1", email: "demo@snapstudio.my", displayName: "Sharveena", lastSeenAt: new Date().toISOString() },
      { firebaseUid: "uid-demo-2", email: "guest@studio.com", displayName: "Guest Studio", lastSeenAt: new Date().toISOString() },
    ].filter((u) => !needle || u.email.includes(needle) || (u.displayName?.toLowerCase().includes(needle) ?? false));
    return { users: hits };
  },

  async listSuperadmins() {
    await delay();
    return {
      granted: [] as import("./types").SuperadminGrant[],
      bootstrap: [{ email: "admin@majaa.app", source: "bootstrap" as const }],
    };
  },

  async grantSuperadmin(input: { email: string; firebaseUid?: string | null }) {
    await delay();
    return {
      id: "grant-mock-1",
      firebaseUid: input.firebaseUid ?? null,
      email: input.email.toLowerCase(),
      grantedByUid: "mock-admin",
      grantedAt: new Date().toISOString(),
      source: "granted" as const,
    };
  },

  async revokeSuperadmin(_grantId: string) {
    await delay();
  },

  async getAdminOverview(): Promise<AdminOverviewMetrics> {
    await delay();
    const db = getMockDb();
    const devices = db.devices.filter((d) => d.licenseStatus === "active");
    const statuses = devices.map((d) => deviceConnectivity(d.lastOnlineAt));
    return {
      totalOrganizations: db.organizations.length,
      registeredDevices: devices.length,
      onlineDevices: statuses.filter((s) => s === "online").length,
      lockedDevices: devices.filter((d) => d.locked).length,
      totalAiPhotos: devices.reduce((s, d) => s + d.aiPhotosGenerated, 0),
      recentDeviceActivity: devices
        .flatMap((d) =>
          d.recentActivity.map((a) => ({
            deviceId: d.id,
            deviceName: d.name,
            at: a.at,
            message: a.message,
          })),
        )
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 8),
      organizationSummaries: db.organizations.map((o) => ({
        id: o.id,
        name: o.name,
        activeDevices: devices.filter((d) => d.organizationId === o.id).length,
        plan: o.plan,
        status: o.subscriptionStatus,
      })),
      deviceStatusCounts: {
        online: statuses.filter((s) => s === "online").length,
        stale: statuses.filter((s) => s === "stale").length,
        offline: statuses.filter((s) => s === "offline").length,
      },
    };
  },

  async exportSubscriberData(orgId: string): Promise<ExportBundle> {
    await delay();
    const org = await mockApi.getOrganization(orgId);
    const devices = await mockApi.listDevicesForOrg(orgId);
    const orders = await mockApi.listOrders(orgId);
    const cloud = await mockApi.getCloudConfig(orgId);
    return {
      exportedAt: new Date().toISOString(),
      organization: org,
      devices,
      orders,
      cloud,
    };
  },
};

export type MajaaApi = typeof mockApi;
