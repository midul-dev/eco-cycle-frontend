import type { ReactNode } from "react";
import { OperatorShell } from "@/components/layout/operator-shell";
import { requireRole } from "@/lib/require-role";

export default async function OperatorLayout({ children }: { children: ReactNode }) {
  const { session } = await requireRole("OPERATOR");

  return (
    <OperatorShell
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
    >
      {children}
    </OperatorShell>
  );
}
