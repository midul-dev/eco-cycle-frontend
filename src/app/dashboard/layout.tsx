import type { ReactNode } from "react";
import { requireRole } from "@/lib/require-role";

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  await requireRole("CUSTOMER");
  return <div className="min-h-screen bg-muted/30">{children}</div>;
}
