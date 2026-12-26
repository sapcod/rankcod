import type { PlatformRole } from "@/services/ecosystem";

export interface DemoAccountEntry {
  role: PlatformRole;
  label: string;
  displayName: string;
  email: string;
  password: string;
  redirectTo: string;
}

export const DEMO_ACCOUNTS: DemoAccountEntry[] = [
  {
    role: "SUPER_ADMIN",
    label: "Super Admin",
    displayName: "Super Admin",
    email: "superadmin@degepe.com",
    password: "Super@1234",
    redirectTo: "/admin/ecosystem",
  },
  {
    role: "ADMIN",
    label: "Admin",
    displayName: "Degepe Admin",
    email: "admin@degepe.com",
    password: "Admin@1234",
    redirectTo: "/admin",
  },
  {
    role: "STAFF",
    label: "Staff",
    displayName: "Maya Moderator",
    email: "staff@degepe.com",
    password: "Staff@1234",
    redirectTo: "/staff",
  },
  {
    role: "CREATOR",
    label: "Creator",
    displayName: "Alex Creator",
    email: "creator@degepe.com",
    password: "Creator@1234",
    redirectTo: "/dashboard",
  },
  {
    role: "USER",
    label: "User / Fan",
    displayName: "Sam Visitor",
    email: "user@degepe.com",
    password: "User@1234",
    redirectTo: "/dashboard",
  },
  {
    role: "BRAND",
    label: "Brand",
    displayName: "Orbit Studio Brand",
    email: "brand@degepe.com",
    password: "Brand@1234",
    redirectTo: "/brand",
  },
  {
    role: "AGENCY",
    label: "Agency",
    displayName: "Apex Creator Agency",
    email: "agency@degepe.com",
    password: "Agency@1234",
    redirectTo: "/agency",
  },
  {
    role: "ADVERTISER",
    label: "Advertiser",
    displayName: "Pulse Ads Manager",
    email: "advertiser@degepe.com",
    password: "Ads@1234",
    redirectTo: "/advertiser",
  },
];
