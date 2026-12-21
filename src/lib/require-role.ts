import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Session } from "./auth";
import { getDashboardPathByRole, normalizeRole, type UserRole } from "./roles";

export async function requireRole(allowedRole: UserRole): Promise<{
  session: Session;
  role: UserRole;
}> {
  const reqHeaders = await headers();
  const cookie = reqHeaders.get("cookie") ?? "";
  if (!cookie) {
    redirect("/login");
  }
  const host = reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host");
  const proto = reqHeaders.get("x-forwarded-proto") ?? "http";
  const baseUrl = host
    ? `${proto}://${host}`
    : (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/+$/, "");

  const res = await fetch(`${baseUrl}/api/auth/get-session`, {
    headers: { cookie },
    cache: "no-store",
  });

  if (!res.ok) {
    redirect("/login");
  }

  const session = (await res.json()) as Session | null;
  if (!session?.user) {
    redirect("/login");
  }

  const role = normalizeRole(session.user.role);
  if (role !== allowedRole) {
    redirect(getDashboardPathByRole(role));
  }

  return { session, role };
}
