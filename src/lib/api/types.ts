export type SubscriptionStatus = "active" | "past_due" | "cancelled" | "trialing";
export type SubscriptionPlan = "starter" | "professional" | "enterprise";
export type OrderStatus = "inquiry" | "quoted" | "confirmed" | "completed" | "cancelled";
export type DeviceConnectivity = "online" | "stale" | "offline";

export interface FeatureEntitlements {
  photo: boolean;
  video: boolean;
  lenticular: boolean;
  aiPhotobooth: boolean;
}

export type PlatformUserRole = "superadmin" | "subscriber";

export interface MeProfile {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  role: PlatformUserRole;
}

export interface PlatformUserSearchHit {
  firebaseUid: string;
  email: string;
  displayName: string | null;
  lastSeenAt: string;
}

export interface SuperadminGrant {
  id: string;
  firebaseUid: string | null;
  email: string;
  grantedByUid: string | null;
  grantedAt: string;
  source: "granted";
}

export interface BootstrapSuperadmin {
  email: string;
  source: "bootstrap";
}

export interface Organization {
  id: string;
  name: string;
  contactEmail: string;
  plan: SubscriptionPlan;
  machineAllowance: number;
  subscriptionStatus: SubscriptionStatus;
  createdAt: string;
  /** Default entitlements for devices that have no device-level setting. */
  featureEntitlements: FeatureEntitlements;
  /** Locks every booth in the organization (non-payment). Past-due / cancelled subscriptions also lock. */
  accountLocked?: boolean;
  /** Optional buttons on guest session share pages (pushed to booths via hub.json). */
  galleryShareWebsiteUrl?: string;
  galleryShareWhatsappUrl?: string;
  galleryMarqueeHeaderText?: string;
  galleryUseR2PublicLinks?: boolean;
}

export interface CloudConfigPublic {
  configured: boolean;
  bucketName?: string;
  publicGalleryDomain?: string;
  endpointHint?: string;
  accessKeyHint?: string;
  version?: number;
  updatedAt?: string;
}

export interface CloudConfigInput {
  accountOrEndpoint: string;
  bucketName: string;
  /** Leave blank when updating to keep the stored value. */
  accessKeyId: string;
  secretAccessKey: string;
  /** Optional public host for static gallery HTML fallback. */
  publicGalleryDomain?: string;
}

/** Cloudflare Workers AI credentials (used for AI photobooth and lenticular AI). */
export interface AiConfigPublic {
  configured: boolean;
  accountIdHint?: string;
  tokenHint?: string;
  version?: number;
  updatedAt?: string;
}

export interface AiConfigInput {
  accountId: string;
  /** Leave blank when updating to keep the stored value. */
  apiToken: string;
}

export type ConfigSource = "device" | "organization" | "none";

/** What a booth will actually use: its own override, else its organization's, else its local App Settings. */
export interface ManualSyncKeyStatus {
  hasPendingKey: boolean;
  keyCreatedAt: string | null;
  keyRedeemedAt: string | null;
}

export interface DeviceConfigSummary {
  cloud: CloudConfigPublic & { source: ConfigSource };
  ai: AiConfigPublic & { source: ConfigSource };
  manualSyncKey?: ManualSyncKeyStatus;
}

export interface ManualSyncKeyIssue {
  licenseKey: string;
  createdAt: string;
}

export interface Device {
  id: string;
  name: string;
  organizationId: string;
  organizationName?: string | null;
  /** Subscriber account email this machine is linked to. */
  linkedEmail?: string | null;
  locked: boolean;
  features: FeatureEntitlements;
  /** True when features come from the organization defaults. */
  featuresInherited?: boolean;
  aiPhotosGenerated: number;
  lastOnlineAt: string;
  licenseStatus: "pending" | "active" | "revoked" | "replaced";
  appVersion?: string | null;
  pairingCode?: string;
  recentActivity: { at: string; message: string }[];
  isController?: boolean;
  forceCompressionMode?: boolean;
  forceGalleryR2PublicLinks?: boolean;
  manageCloudAutoDelete?: boolean;
  cloudAutoDeleteEnabled?: boolean;
  cloudAutoDeleteAfterDays?: number;
}

export interface DevicePatch {
  name?: string;
  /** `null` or empty clears the organization assignment. */
  organizationId?: string | null;
  locked?: boolean;
  /** `null` resets to the organization defaults. */
  features?: FeatureEntitlements | null;
  /** `null` clears the link. */
  linkedEmail?: string | null;
  isController?: boolean;
  forceCompressionMode?: boolean;
  forceGalleryR2PublicLinks?: boolean;
  manageCloudAutoDelete?: boolean;
  cloudAutoDeleteEnabled?: boolean;
  cloudAutoDeleteAfterDays?: number;
}

export interface Order {
  id: string;
  organizationId: string;
  clientName: string;
  eventName: string;
  eventType: string;
  eventDate: string;
  packageName: string;
  addOns: string[];
  totalPrice: number;
  deposit: number;
  status: OrderStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderInput = Omit<Order, "id" | "organizationId" | "createdAt" | "updatedAt">;

export interface DashboardMetrics {
  totalMachines: number;
  onlineMachines: number;
  upcomingEvents: number;
  bookedRevenue: number;
  depositsCollected: number;
  outstandingBalances: number;
  aiPhotosGenerated: number;
  revenueSeries: { month: string; booked: number; collected: number }[];
  recentOrders: Order[];
  upcomingEventsList: Order[];
  machineSummaries: {
    id: string;
    name: string;
    connectivity: DeviceConnectivity;
    locked: boolean;
    aiPhotosGenerated: number;
    lastOnlineAt: string;
  }[];
}

export interface RevenueReport {
  totalBookedValue: number;
  depositsCollected: number;
  outstandingBalances: number;
  completedEventRevenue: number;
  monthlySeries: { month: string; amount: number }[];
  orders: Order[];
}

export interface AdminOverviewMetrics {
  totalOrganizations: number;
  registeredDevices: number;
  onlineDevices: number;
  lockedDevices: number;
  totalAiPhotos: number;
  recentDeviceActivity: { deviceId: string; deviceName: string; at: string; message: string }[];
  organizationSummaries: {
    id: string;
    name: string;
    activeDevices: number;
    plan: SubscriptionPlan;
    status: SubscriptionStatus;
  }[];
  deviceStatusCounts: { online: number; stale: number; offline: number };
}

export interface ClaimDeviceInput {
  code: string;
  organizationId?: string | undefined;
  label?: string | undefined;
  linkedEmail?: string | undefined;
}

export interface ReplaceDeviceInput {
  newCode: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ExportBundle {
  exportedAt: string;
  organization: Organization;
  devices: Device[];
  orders: Order[];
  cloud: CloudConfigPublic;
}
