"use client";

import {
  ArrowRight,
  Recycle,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { formatStatusLabel } from "@/lib/request-types";

interface AdminAnalytics {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledRequests: number;
    completedRequests: number;
    totalWasteCollected: number;
    totalRecycledWaste: number;
    totalRevenue: number;
  };
  monthlyTrends: Array<{ month: string; requests: number; revenue: number }>;
  categoryWaste: Array<{ category: string; weightKg: number }>;
  recycledVsNonRecycled: Array<{ name: string; value: number }>;
  areaStats: Array<{ area: string; requests: number; weightKg: number }>;
  recyclingCenterPerformance: Array<{
    center: string;
    processedItems: number;
    recycledWeightKg: number;
  }>;
  statusDistribution: Array<{ status: string; count: number }>;
}

const PIE_COLORS = ["#14532D", "#CBD5E1"];

const STATUS_ORDER = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
] as const;

const STATUS_COLOR: Record<string, string> = {
  REQUESTED: "#64748B",
  APPROVED: "#60A5FA",
  SCHEDULED: "#2563EB",
  COLLECTED: "#334155",
  AWAITING_PAYMENT: "#D97706",
  PAID: "#166534",
  COMPLETED: "#14532D",
  CANCELLED: "#B91C1C",
  REJECTED: "#991B1B",
};

function getStatusColor(status: string): string {
  return STATUS_COLOR[status] ?? "#64748B";
}

function getSharePct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

interface StatusChartDatum {
  rawStatus: string;
  label: string;
  count: number;
  sharePct: number;
  color: string;
}

function MonthlyRequestsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { month: string; requests: number } }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{datum.month}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        {datum.requests} {datum.requests === 1 ? "request" : "requests"}
      </p>
    </div>
  );
}

function MonthlyRevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { month: string; revenue: number } }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{datum.month}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        Revenue:{" "}
        <span className="font-semibold text-foreground">${datum.revenue.toFixed(2)}</span>
      </p>
    </div>
  );
}

function CategoryWasteTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { category: string; weightKg: number; sharePct: number } }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{datum.category}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        {datum.weightKg.toFixed(1)} kg ({datum.sharePct}% of collected)
      </p>
    </div>
  );
}

function DiversionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { name: string; value: number; sharePct: number; color: string } }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <div className="flex items-center gap-2">
        <span
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: datum.color }}
          aria-hidden="true"
        />
        <span className="font-semibold text-foreground">{datum.name}</span>
      </div>
      <p className="mt-1 tabular-nums text-muted-foreground">
        {datum.value.toFixed(1)} kg ({datum.sharePct}%)
      </p>
    </div>
  );
}

function AreaStatsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { area: string; requests: number; weightKg: number } }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{datum.area}</p>
      <div className="mt-1.5 space-y-1 tabular-nums text-muted-foreground">
        <p className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            Requests
          </span>
          <span className="font-medium text-foreground">{datum.requests}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-slate-400" aria-hidden="true" />
            Weight
          </span>
          <span className="font-medium text-foreground">{datum.weightKg.toFixed(1)} kg</span>
        </p>
      </div>
    </div>
  );
}

function CenterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload?: { center: string; processedItems: number; recycledWeightKg: number };
  }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{datum.center}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        Recycled:{" "}
        <span className="font-semibold text-foreground">
          {datum.recycledWeightKg.toFixed(1)} kg
        </span>
      </p>
      <p className="tabular-nums text-muted-foreground">
        {datum.processedItems} processed {datum.processedItems === 1 ? "item" : "items"}
      </p>
    </div>
  );
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: StatusChartDatum }>;
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <div className="flex items-center gap-2">
        <span
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: datum.color }}
          aria-hidden="true"
        />
        <span className="font-semibold text-foreground">{datum.label}</span>
      </div>
      <p className="mt-1 tabular-nums text-muted-foreground">
        {datum.count} {datum.count === 1 ? "request" : "requests"} ({datum.sharePct}%)
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminAnalytics>("/analytics/admin", {
        cache: "no-store",
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin analytics");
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

  const summary = data?.summary;
  const totalCustomers = summary?.totalCustomers ?? 0;
  const totalOperators = summary?.totalOperators ?? 0;
  const totalRequests = summary?.totalRequests ?? 0;
  const pendingRequests = summary?.pendingRequests ?? 0;
  const scheduledRequests = summary?.scheduledRequests ?? 0;
  const completedRequests = summary?.completedRequests ?? 0;
  const totalWaste = summary?.totalWasteCollected ?? 0;
  const totalRecycled = summary?.totalRecycledWaste ?? 0;
  const totalRevenue = summary?.totalRevenue ?? 0;

  const cancelledOrRejected = useMemo(() => {
    let sum = 0;
    for (const row of data?.statusDistribution ?? []) {
      if (row.status === "CANCELLED" || row.status === "REJECTED") {
        sum += row.count;
      }
    }
    return sum;
  }, [data]);

  const activeCount = Math.max(0, totalRequests - completedRequests - cancelledOrRejected);
  const otherActive = Math.max(
    0,
    totalRequests - pendingRequests - scheduledRequests - completedRequests - cancelledOrRejected,
  );

  const pendingPct = getSharePct(pendingRequests, totalRequests);
  const scheduledPct = getSharePct(scheduledRequests, totalRequests);
  const completedPct = getSharePct(completedRequests, totalRequests);
  const cancelledPct = getSharePct(cancelledOrRejected, totalRequests);
  const otherActivePct = Math.max(
    0,
    100 - pendingPct - scheduledPct - completedPct - cancelledPct,
  );
  const diversionPct = getSharePct(totalRecycled, totalWaste);
  const avgRequestsPerOperator =
    totalOperators > 0 ? (totalRequests / totalOperators).toFixed(1) : null;
  const topCategory = useMemo(() => {
    const rows = data?.categoryWaste ?? [];
    if (rows.length === 0) return null;
    return [...rows].sort((a, b) => b.weightKg - a.weightKg)[0] ?? null;
  }, [data]);
  const latestMonthRevenue = useMemo(() => {
    const rows = data?.monthlyTrends ?? [];
    if (rows.length === 0) return null;
    return rows[rows.length - 1] ?? null;
  }, [data]);

  const categoryChartData = useMemo(() => {
    const rows = data?.categoryWaste ?? [];
    const totalCat = rows.reduce((sum, r) => sum + r.weightKg, 0);
    return [...rows]
      .sort((a, b) => b.weightKg - a.weightKg)
      .map((row) => ({
        category: row.category,
        weightKg: Number(row.weightKg.toFixed(1)),
        sharePct: getSharePct(row.weightKg, totalCat),
      }));
  }, [data]);

  const diversionChartData = useMemo(() => {
    const rows = data?.recycledVsNonRecycled ?? [];
    const sum = rows.reduce((acc, r) => acc + r.value, 0);
    return rows.map((row, idx) => ({
      name: row.name,
      value: Number(row.value.toFixed(1)),
      sharePct: getSharePct(row.value, sum),
      color: PIE_COLORS[idx % PIE_COLORS.length],
    }));
  }, [data]);

  const centerChartData = useMemo(() => {
    const rows = data?.recyclingCenterPerformance ?? [];
    return [...rows]
      .sort((a, b) => b.recycledWeightKg - a.recycledWeightKg)
      .map((row) => ({
        ...row,
        recycledWeightKg: Number(row.recycledWeightKg.toFixed(1)),
      }));
  }, [data]);

  const statusChartData = useMemo<StatusChartDatum[]>(() => {
    const rows = data?.statusDistribution ?? [];
    return [...rows]
      .sort((a, b) => {
        const ai = STATUS_ORDER.indexOf(a.status as (typeof STATUS_ORDER)[number]);
        const bi = STATUS_ORDER.indexOf(b.status as (typeof STATUS_ORDER)[number]);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      })
      .map((row) => ({
        rawStatus: row.status,
        label: formatStatusLabel(row.status),
        count: row.count,
        sharePct: getSharePct(row.count, totalRequests),
        color: getStatusColor(row.status),
      }));
  }, [data, totalRequests]);

  const activePct = getSharePct(activeCount, totalRequests);
  const categoryChartHeight = Math.max(220, categoryChartData.length * 44 + 24);
  const centerChartHeight = Math.max(220, centerChartData.length * 44 + 24);
  const statusChartHeight = Math.max(220, statusChartData.length * 42 + 24);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Admin dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live analytics across collections, recycling output, and verified revenue
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 w-fit shrink-0 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          disabled={loading}
          onClick={() => void fetchAnalytics()}
        >
          <RefreshCw
            className={`size-4 text-muted-foreground ${loading ? "animate-spin" : ""}`}
            strokeWidth={1.75}
          />
          Refresh
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchAnalytics()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-3 h-9 w-28" />
                <div className="mt-5 border-t border-slate-100 pt-3">
                  <Skeleton className="h-3 w-36" />
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col rounded-xl border border-border bg-card p-5"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-2.5 h-7 w-20" />
                <Skeleton className="mt-2 h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-80 w-full rounded-xl lg:col-span-7" />
            <Skeleton className="h-80 w-full rounded-xl lg:col-span-5" />
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-7" />
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-5" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      ) : data && summary ? (
        <>
          {/* Headline KPI Row */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <p className="text-sm font-medium text-muted-foreground">Total revenue</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                ${totalRevenue.toFixed(2)}
              </p>
              <p className="mt-auto border-t border-slate-100 pt-3.5 text-xs tabular-nums text-muted-foreground">
                {latestMonthRevenue
                  ? `${latestMonthRevenue.month}: $${latestMonthRevenue.revenue.toFixed(2)} via Stripe`
                  : "Confirmed via Stripe Checkout"}
              </p>
            </div>

            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <p className="text-sm font-medium text-muted-foreground">Waste collected</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalWaste.toFixed(1)}
                <span className="ml-1.5 text-base font-medium text-muted-foreground">kg</span>
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs text-muted-foreground">
                <span className="truncate tabular-nums">
                  {topCategory
                    ? `Top stream: ${topCategory.category}`
                    : "No collected weights yet"}
                </span>
                <Link
                  href="/admin/categories"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Catalog
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <p className="text-sm font-medium text-muted-foreground">Total requests</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalRequests}
              </p>
              <div className="mt-auto space-y-2 border-t border-slate-100 pt-3.5">
                <div
                  className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Request breakdown: ${completedRequests} completed, ${activeCount} active, ${cancelledOrRejected} cancelled or rejected`}
                >
                  {completedRequests > 0 ? (
                    <div className="h-full bg-primary" style={{ width: `${completedPct}%` }} />
                  ) : null}
                  {scheduledRequests > 0 ? (
                    <div className="h-full bg-blue-600" style={{ width: `${scheduledPct}%` }} />
                  ) : null}
                  {pendingRequests > 0 ? (
                    <div className="h-full bg-amber-600" style={{ width: `${pendingPct}%` }} />
                  ) : null}
                  {otherActive > 0 ? (
                    <div className="h-full bg-slate-700" style={{ width: `${otherActivePct}%` }} />
                  ) : null}
                  {cancelledOrRejected > 0 ? (
                    <div className="h-full bg-destructive" style={{ width: `${cancelledPct}%` }} />
                  ) : null}
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {totalRequests > 0
                    ? `${completedRequests} completed · ${activeCount} active · ${cancelledOrRejected} cancelled`
                    : "No requests submitted yet"}
                </p>
              </div>
            </div>
          </div>

          {/* Operational Breakdown Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Total customers</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalCustomers}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate tabular-nums">
                  {totalOperators > 0
                    ? `${(totalCustomers / totalOperators).toFixed(1)} per operator`
                    : "Registered accounts"}
                </span>
                <Link
                  href="/admin/requests"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Requests
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Total operators</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalOperators}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate tabular-nums">
                  {avgRequestsPerOperator
                    ? `${avgRequestsPerOperator} avg requests each`
                    : "No operators added yet"}
                </span>
                <Link
                  href="/admin/operators"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Manage
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Recycled waste</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalRecycled.toFixed(1)}
                <span className="ml-1 text-sm font-medium text-muted-foreground">kg</span>
              </p>
              <p className="mt-3 truncate text-xs tabular-nums text-muted-foreground">
                {totalWaste > 0
                  ? `${diversionPct}% diversion rate of collected`
                  : "No processed recycling data yet"}
              </p>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Pending</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {pendingRequests}
              </p>
              <p className="mt-3 truncate text-xs tabular-nums text-muted-foreground">
                {pendingPct}% of total requests
              </p>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Scheduled</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {scheduledRequests}
              </p>
              <p className="mt-3 truncate text-xs tabular-nums text-muted-foreground">
                {scheduledPct}% of total requests
              </p>
            </div>

            <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Completed</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {completedRequests}
              </p>
              <p className="mt-3 truncate text-xs tabular-nums text-muted-foreground">
                {completedPct}% completion rate
              </p>
            </div>
          </div>

          {/* Row 1: Primary Revenue Trend & Monthly Requests */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Monthly revenue
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Verified Stripe payments by month
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  ${totalRevenue.toFixed(2)} total
                </span>
              </div>
              {data.monthlyTrends.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No revenue data yet
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.monthlyTrends}
                      margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        width={48}
                        tickFormatter={(value: number) => `$${value}`}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<MonthlyRevenueTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#14532D"
                        strokeWidth={2}
                        fill="#14532D"
                        fillOpacity={0.05}
                        dot={{ r: 3.5, fill: "#FFFFFF", stroke: "#14532D", strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: "#14532D", stroke: "#FFFFFF", strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Monthly requests
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Pickup volume per month
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  {totalRequests} total
                </span>
              </div>
              {data.monthlyTrends.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No request data yet
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.monthlyTrends}
                      margin={{ top: 20, right: 8, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        width={32}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "#F1F5F9" }}
                        content={<MonthlyRequestsTooltip />}
                      />
                      <Bar dataKey="requests" radius={[6, 6, 0, 0]} maxBarSize={36}>
                        {data.monthlyTrends.map((entry, idx) => (
                          <Cell
                            key={entry.month}
                            fill={
                              idx === data.monthlyTrends.length - 1 ? "#14532D" : "#CBD5E1"
                            }
                          />
                        ))}
                        <LabelList
                          dataKey="requests"
                          position="top"
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            fill: "#0F172A",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Waste Category Distribution & Recycled vs Non-Recycled */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Collected waste by category
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Ranked actual kilograms collected per material
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  {totalWaste.toFixed(1)} kg
                </span>
              </div>
              {categoryChartData.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No collected waste data yet
                </p>
              ) : (
                <div className="w-full" style={{ height: categoryChartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 48, left: 0, bottom: 4 }}
                      barCategoryGap="24%"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis
                        type="number"
                        tickFormatter={(value: number) => `${value}`}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={84}
                        tick={{ fontSize: 11, fill: "#0F172A" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} content={<CategoryWasteTooltip />} />
                      <Bar dataKey="weightKg" radius={[0, 6, 6, 0]} maxBarSize={24}>
                        {categoryChartData.map((entry, idx) => (
                          <Cell
                            key={entry.category}
                            fill={idx === 0 && entry.weightKg > 0 ? "#14532D" : "#CBD5E1"}
                          />
                        ))}
                        <LabelList
                          dataKey="weightKg"
                          position="right"
                          formatter={(value) => `${Number(value).toFixed(1)} kg`}
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            fill: "#0F172A",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Recycled vs non-recycled
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Processed material diversion ratio
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  {diversionPct}% diverted
                </span>
              </div>
              {diversionChartData.every((item) => item.value === 0) ? (
                <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
                  <Recycle className="size-5 text-muted-foreground" strokeWidth={1.75} />
                  <p className="mt-2 text-sm text-muted-foreground">
                    No processed recycling data yet
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-between gap-4 border-t border-slate-100 pt-4">
                  <div className="relative mx-auto h-48 w-full max-w-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={diversionChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="62%"
                          outerRadius="88%"
                          paddingAngle={2}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        >
                          {diversionChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<DiversionTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                        {diversionPct}%
                      </p>
                      <p className="text-xs text-muted-foreground">recycled</p>
                    </div>
                  </div>
                  <ul className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                    {diversionChartData.map((entry) => (
                      <li key={entry.name} className="flex items-center justify-between gap-3">
                        <span className="inline-flex min-w-0 items-center gap-2 text-foreground">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: entry.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{entry.name}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {entry.value.toFixed(1)} kg
                          </span>{" "}
                          ({entry.sharePct}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Area-wise Stats & Recycling Center Performance */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Area-wise collection stats
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Requests and collected weight compared by area
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  {data.areaStats.length} {data.areaStats.length === 1 ? "area" : "areas"}
                </span>
              </div>
              {data.areaStats.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No area statistics yet
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.areaStats}
                      margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                      barGap={4}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="area"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        width={36}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} content={<AreaStatsTooltip />} />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                      />
                      <Bar
                        dataKey="requests"
                        name="Requests"
                        fill="#14532D"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={22}
                      />
                      <Bar
                        dataKey="weightKg"
                        name="Weight (kg)"
                        fill="#94A3B8"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Recycling center performance
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Recycled weight processed per facility
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                  {centerChartData.length}{" "}
                  {centerChartData.length === 1 ? "center" : "centers"}
                </span>
              </div>
              {centerChartData.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No center processing data yet
                </p>
              ) : (
                <div className="w-full" style={{ height: centerChartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={centerChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 48, left: 0, bottom: 4 }}
                      barCategoryGap="24%"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis
                        type="number"
                        tickFormatter={(value: number) => `${value}`}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="center"
                        width={92}
                        tick={{ fontSize: 11, fill: "#0F172A" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} content={<CenterTooltip />} />
                      <Bar dataKey="recycledWeightKg" radius={[0, 6, 6, 0]} maxBarSize={24}>
                        {centerChartData.map((entry, idx) => (
                          <Cell
                            key={entry.center}
                            fill={idx === 0 && entry.recycledWeightKg > 0 ? "#14532D" : "#CBD5E1"}
                          />
                        ))}
                        <LabelList
                          dataKey="recycledWeightKg"
                          position="right"
                          formatter={(value) => `${Number(value).toFixed(1)} kg`}
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            fill: "#0F172A",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Row 4: Request Status Distribution */}
          <div className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Request status distribution
                </h2>
                <p className="text-xs text-muted-foreground">
                  Count of all platform requests across workflow stages
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {totalRequests} total
              </span>
            </div>

            {statusChartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No status data yet</p>
            ) : (
              <>
                <div className="space-y-2.5 border-t border-slate-100 pt-4">
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={`Outcomes: ${completedRequests} completed, ${activeCount} active, ${cancelledOrRejected} cancelled or rejected`}
                  >
                    {completedRequests > 0 ? (
                      <div className="h-full bg-primary" style={{ width: `${completedPct}%` }} />
                    ) : null}
                    {activeCount > 0 ? (
                      <div className="h-full bg-blue-600" style={{ width: `${activePct}%` }} />
                    ) : null}
                    {cancelledOrRejected > 0 ? (
                      <div className="h-full bg-destructive" style={{ width: `${cancelledPct}%` }} />
                    ) : null}
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 shrink-0 rounded-full bg-primary" />
                        <span className="truncate">Completed</span>
                      </span>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {completedRequests}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({completedPct}%)
                        </span>
                      </p>
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 shrink-0 rounded-full bg-blue-600" />
                        <span className="truncate">Active</span>
                      </span>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {activeCount}{" "}
                        <span className="font-normal text-muted-foreground">({activePct}%)</span>
                      </p>
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 shrink-0 rounded-full bg-destructive" />
                        <span className="truncate">Cancelled</span>
                      </span>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {cancelledOrRejected}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({cancelledPct}%)
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="w-full" style={{ height: statusChartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={statusChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 32, left: 0, bottom: 4 }}
                      barCategoryGap="24%"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={92}
                        tick={{ fontSize: 11, fill: "#0F172A" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} content={<StatusTooltip />} />
                      <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={24}>
                        {statusChartData.map((entry) => (
                          <Cell key={entry.rawStatus} fill={entry.color} />
                        ))}
                        <LabelList
                          dataKey="count"
                          position="right"
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            fill: "#0F172A",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
