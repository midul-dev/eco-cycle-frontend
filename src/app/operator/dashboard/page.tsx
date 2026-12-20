import { requireRole } from "@/lib/require-role";

export default async function OperatorDashboardPage() {
  const { session, role } = await requireRole("OPERATOR");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Operator Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {session.user.name} ({session.user.email})
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6 space-y-2">
        <p className="text-sm font-medium">Role: {role}</p>
        <p className="text-sm text-muted-foreground">
          Check the notification bell for newly assigned pickup requests.
        </p>
      </div>
    </div>
  );
}
