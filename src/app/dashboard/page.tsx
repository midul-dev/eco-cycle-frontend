"use client";

import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatStatusLabel,
  getPaymentStatusClassName,
  getRequestStatusClassName,
  type CollectionRequest,
} from "@/lib/request-types";

interface CustomerAnalytics {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    scheduledRequests: number;
    completedRequests: number;
    totalWasteCollected: number;
    totalAmountPaid: number;
  };
  statusOverview: Array<{ status: string; count: number }>;
  recentRequests: CollectionRequest[];
}

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CustomerAnalytics>("/analytics/customer", {
        cache: "no-store",
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAnalytics();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAnalytics]);

  const cards = data
    ? [
        { label: "Total Requests", value: String(data.summary.totalRequests), icon: ClipboardList },
        { label: "Pending", value: String(data.summary.pendingRequests), icon: Clock },
        { label: "Scheduled", value: String(data.summary.scheduledRequests), icon: CalendarCheck },
        { label: "Completed", value: String(data.summary.completedRequests), icon: CheckCircle2 },
        { label: "Waste Collected", value: `${data.summary.totalWasteCollected} kg`, icon: Scale },
        { label: "Total Paid", value: `$${data.summary.totalAmountPaid.toFixed(2)}`, icon: DollarSign },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customer Overview</h1>
          <p className="text-sm text-muted-foreground">
            Live summary of your pickups, recycled weight, and payments.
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

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchAnalytics()}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-xl border bg-card p-5 flex items-center gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-semibold tracking-tight">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Status Overview Chart */}
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Request Status Overview</h2>
              {data.statusOverview.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No requests submitted yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.statusOverview.map((row) => ({
                        status: formatStatusLabel(row.status),
                        count: row.count,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#047857" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Recent Requests */}
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent Requests</h2>
                <Link
                  href="/dashboard/requests"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  View all
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {data.recentRequests.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  You haven&apos;t submitted any pickup requests yet.
                </p>
              ) : (
                <div className="divide-y">
                  {data.recentRequests.map((req) => (
                    <Link
                      key={req._id}
                      href={`/dashboard/requests/${req._id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-muted/40 rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div>
                        <p className="font-medium">{req.requestNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(req.createdAt).toLocaleDateString()} · $
                          {(req.finalFee ?? req.estimatedFee).toFixed(2)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={getRequestStatusClassName(req.requestStatus)}
                        >
                          {formatStatusLabel(req.requestStatus)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={getPaymentStatusClassName(req.paymentStatus)}
                        >
                          {formatStatusLabel(req.paymentStatus)}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
