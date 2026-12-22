import type { ReactNode } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { requireRole } from "@/lib/require-role";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { session } = await requireRole("ADMIN");

  return (
    <AdminShell
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
    >
      {children}
    </AdminShell>
  );
}
