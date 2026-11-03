import { Building2, Cpu, LayoutDashboard, Link2, MonitorSmartphone, Settings, Shield } from "lucide-react";

export const subscriberNav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true, tourId: "nav-overview" },
  { to: "/dashboard/machines", label: "Machines", icon: MonitorSmartphone, tourId: "nav-machines" },
  { to: "/dashboard/settings", label: "Settings", icon: Settings, tourId: "nav-settings" },
] as const;

export const adminNav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/organizations", label: "Organizations", icon: Building2 },
  { to: "/admin/devices", label: "Devices", icon: Cpu },
  { to: "/admin/devices/link", label: "Link Device", icon: Link2 },
  { to: "/admin/team", label: "Superadmins", icon: Shield },
] as const;
