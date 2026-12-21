import type { ReactNode } from "react";
import { CustomerShell } from "@/components/layout/customer-shell";
import { requireRole } from "@/lib/require-role";

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  const { session } = await requireRole("CUSTOMER");

  return (
    <CustomerShell
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
    >
      {children}
    </CustomerShell>
  );
}
