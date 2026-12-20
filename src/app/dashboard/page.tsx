import { ArrowRight, CalendarPlus, ClipboardList, User } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/require-role";

export default async function CustomerDashboardPage() {
  const { session } = await requireRole("CUSTOMER");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back, {session.user.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Schedule pickups, track your requests, and keep your profile updated.
          </p>
        </div>
        <Button
          className="bg-emerald-700 text-white hover:bg-emerald-800 w-fit"
          nativeButton={false}
          render={<Link href="/dashboard/request-pickup" />}
        >
          <CalendarPlus className="size-4" />
          Request Pickup
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/dashboard/request-pickup"
          className="group rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm space-y-2"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <CalendarPlus className="size-4" />
          </span>
          <h2 className="text-base font-semibold">Request Waste Pickup</h2>
          <p className="text-sm text-muted-foreground">
            Choose categories, estimate weights, and book your preferred slot.
          </p>
          <span className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-emerald-700">
            Start booking
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          href="/dashboard/requests"
          className="group rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm space-y-2"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ClipboardList className="size-4" />
          </span>
          <h2 className="text-base font-semibold">My Requests</h2>
          <p className="text-sm text-muted-foreground">
            Search, filter, and inspect the live status of your pickup requests.
          </p>
          <span className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-emerald-700">
            View requests
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          href="/dashboard/profile"
          className="group rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm space-y-2"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <User className="size-4" />
          </span>
          <h2 className="text-base font-semibold">Profile Settings</h2>
          <p className="text-sm text-muted-foreground">
            Update your name, phone number, and profile photo anytime.
          </p>
          <span className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-emerald-700">
            Manage profile
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
