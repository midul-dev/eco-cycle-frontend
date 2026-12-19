import { requireRole } from "@/lib/require-role";
import { LogoutButton } from "@/components/shared/logout-button";

export default async function CustomerDashboardPage() {
  const { session, role } = await requireRole("CUSTOMER");

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customer Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {session.user.name} ({session.user.email})
          </p>
        </div>
        <LogoutButton />
      </div>

      <div className="rounded-xl border bg-card p-6 space-y-2">
        <p className="text-sm font-medium">Role: {role}</p>
        <p className="text-sm text-muted-foreground">
          Placeholder page for Slice 1 auth and role guard verification.
        </p>
      </div>
    </main>
  );
}
