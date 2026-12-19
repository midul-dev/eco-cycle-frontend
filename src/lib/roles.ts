export type UserRole = "CUSTOMER" | "OPERATOR" | "ADMIN";

const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  CUSTOMER: "/dashboard",
  OPERATOR: "/operator/dashboard",
  ADMIN: "/admin/dashboard",
};

export function normalizeRole(value: unknown): UserRole {
  if (value === "ADMIN" || value === "OPERATOR" || value === "CUSTOMER") {
    return value;
  }
  return "CUSTOMER";
}

export function getDashboardPathByRole(role: unknown): string {
  return ROLE_DASHBOARD_MAP[normalizeRole(role)];
}
