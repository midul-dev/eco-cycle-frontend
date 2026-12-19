import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type Session } from "./auth";
import { getDashboardPathByRole, normalizeRole, type UserRole } from "./roles";

export async function requireRole(allowedRole: UserRole): Promise<{
  session: Session;
  role: UserRole;
}> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = normalizeRole(session.user.role);
  if (role !== allowedRole) {
    redirect(getDashboardPathByRole(role));
  }

  return { session, role };
}
