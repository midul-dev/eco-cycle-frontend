"use client";

import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Scale,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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

interface OperatorAnalytics {
  summary: {
    totalAssigned: number;
    newAssigned: number;
    scheduled: number;
    collected: number;
    completed: number;
    totalCollectedWeight: number;
  };
  statusOverview: Array<{ status: string; count: number }>;
  categoryDistribution: Array<{ category: string; weightKg: number }>;
}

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
  APPROVED: "#3B82F6",
  SCHEDULED: "#2563EB",
  COLLECTED: "#0D9488",
  AWAITING_PAYMENT: "#D97706",
  PAID: "#059669",
  COMPLETED: "#14532D",
  CANCELLED: "#DC2626",
  REJECTED: "#B91C1C",
};

const CATEGORY_PALETTE = [
  "#14532D",
  "#0F766E",
  "#1D4ED8",
  "#475569",
  "#64748B",
  "#94A3B8",
] as const;

function getCategoryColor(index: number): string {
  return CATEGORY_PALETTE[index % CATEGORY_PALETTE.length];
}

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

interface CategoryChartDatum {
  category: string;
  weightKg: number;
  sharePct: number;
  color: string;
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
        {datum.count} {datum.count === 1 ? "job" : "jobs"} ({datum.sharePct}%)
      </p>
    </div>
  );
}

function CategoryTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: CategoryChartDatum }>;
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
        <span className="font-semibold text-foreground">{datum.category}</span>
      </div>
      <p className="mt-1 tabular-nums text-muted-foreground">
        {datum.weightKg.toFixed(1)} kg ({datum.sharePct}% of collected)
      </p>
    </div>
  );
}

export default function OperatorDashboardPage() {
  const [data, setData] = useState<OperatorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OperatorAnalytics>("/analytics/operator", {
        cache: "no-store",
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load operator analytics");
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
  const totalAssigned = summary?.totalAssigned ?? 0;
  const newAssigned = summary?.newAssigned ?? 0;
  const scheduled = summary?.scheduled ?? 0;
  const collected = summary?.collected ?? 0;
  const completed = summary?.completed ?? 0;
  const totalWeight = summary?.totalCollectedWeight ?? 0;

  const cancelledOrRejected = useMemo(() => {
    let sum = 0;
    for (const row of data?.statusOverview ?? []) {
      if (row.status === "CANCELLED" || row.status === "REJECTED") {
        sum += row.count;
      }
    }
    return sum;
  }, [data]);

  const newPct = getSharePct(newAssigned, totalAssigned);
  const scheduledPct = getSharePct(scheduled, totalAssigned);
  const collectedPct = getSharePct(collected, totalAssigned);
  const completedPct = getSharePct(completed, totalAssigned);
  const cancelledPct = getSharePct(cancelledOrRejected, totalAssigned);
  const activeCount = newAssigned + scheduled + collected;
  const activePct = getSharePct(activeCount, totalAssigned);

  const statusChartData = useMemo<StatusChartDatum[]>(() => {
    const rows = data?.statusOverview ?? [];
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
        sharePct: getSharePct(row.count, totalAssigned),
        color: getStatusColor(row.status),
      }));
  }, [data, totalAssigned]);

  const categoryChartData = useMemo<CategoryChartDatum[]>(() => {
    const rows = data?.categoryDistribution ?? [];
    const totalCatWeight = rows.reduce((sum, r) => sum + r.weightKg, 0);
    return [...rows]
      .sort((a, b) => b.weightKg - a.weightKg)
      .map((row, index) => ({
        category: row.category,
        weightKg: Number(row.weightKg.toFixed(1)),
        sharePct: getSharePct(row.weightKg, totalCatWeight),
        color: getCategoryColor(index),
      }));
  }, [data]);

  const totalCategoryWeight = useMemo(
    () => categoryChartData.reduce((sum, row) => sum + row.weightKg, 0),
    [categoryChartData],
  );
  const topCategory = categoryChartData[0] ?? null;
  const statusChartHeight = Math.max(220, statusChartData.length * 44 + 24);
  const categoryChartHeight = Math.max(220, categoryChartData.length * 46 + 24);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Operator overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live workload summary and collected weight distribution.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/operator/recycling" />}
          >
            Recycling queue
          </Button>
          <Button
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/operator/requests" />}
          >
            Assigned requests
          </Button>
        </div>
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="size-4 rounded" />
                </div>
                <Skeleton className="mt-3 h-8 w-20" />
                <div className="mt-auto space-y-2 pt-5">
                  <Skeleton className="h-1.5 w-full rounded-full" />
                  <Skeleton className="h-3 w-36" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3.5 w-60" />
              </div>
              <Skeleton className="h-2.5 w-full rounded-full" />
              <Skeleton className="h-56 w-full rounded-lg" />
            </div>
            <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3.5 w-52" />
              </div>
              <Skeleton className="mx-auto size-48 rounded-full" />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-56 w-full rounded-lg" />
          </div>
        </div>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Total Assigned */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Total assigned</p>
                <ClipboardList
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalAssigned}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div
                  className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Assigned breakdown: ${completed} completed, ${collected} collected, ${scheduled} scheduled, ${newAssigned} approved, ${cancelledOrRejected} cancelled or rejected`}
                >
                  {completed > 0 ? (
                    <div className="h-full bg-primary" style={{ width: `${completedPct}%` }} />
                  ) : null}
                  {collected > 0 ? (
                    <div className="h-full bg-teal-600" style={{ width: `${collectedPct}%` }} />
                  ) : null}
                  {scheduled > 0 ? (
                    <div className="h-full bg-blue-600" style={{ width: `${scheduledPct}%` }} />
                  ) : null}
                  {newAssigned > 0 ? (
                    <div className="h-full bg-amber-500" style={{ width: `${newPct}%` }} />
                  ) : null}
                  {cancelledOrRejected > 0 ? (
                    <div className="h-full bg-red-600" style={{ width: `${cancelledPct}%` }} />
                  ) : null}
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {totalAssigned > 0
                    ? `${completed} completed · ${activeCount} active · ${cancelledOrRejected} cancelled`
                    : "No jobs assigned yet"}
                </p>
              </div>
            </div>

            {/* New / Approved */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">New / approved</p>
                <Inbox className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {newAssigned}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${newPct}%` }} />
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {newPct}% awaiting schedule
                </p>
              </div>
            </div>

            {/* Scheduled */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Scheduled</p>
                <CalendarCheck
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {scheduled}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${scheduledPct}%` }}
                  />
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {scheduledPct}% of assigned jobs
                </p>
              </div>
            </div>

            {/* Collected / Paid */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Collected / paid</p>
                <Truck className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {collected}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-teal-600"
                    style={{ width: `${collectedPct}%` }}
                  />
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {collectedPct}% pending recycling
                </p>
              </div>
            </div>

            {/* Completed */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <CheckCircle2
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {completed}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${completedPct}%` }}
                  />
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {completedPct}% completion rate
                </p>
              </div>
            </div>

            {/* Total Waste Collected */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Total waste collected</p>
                <Scale className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {totalWeight.toFixed(1)}
                <span className="ml-1.5 text-base font-medium text-muted-foreground">kg</span>
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
                <span className="truncate tabular-nums">
                  {topCategory
                    ? `Top: ${topCategory.category} (${topCategory.weightKg.toFixed(1)} kg)`
                    : "No collected weights yet"}
                </span>
                <Link
                  href="/operator/recycling"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Recycling
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </div>

          {/* Primary Analytics Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Status Breakdown Chart */}
            <div className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Collection stats by status
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Assigned jobs across each workflow stage
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                  {totalAssigned} total
                </span>
              </div>

              {statusChartData.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No assigned requests yet.
                </p>
              ) : (
                <>
                  {/* Outcome Summary Strip */}
                  <div className="space-y-2.5 border-t border-border pt-4">
                    <div
                      className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={`Job outcomes: ${completed} completed, ${activeCount} active, ${cancelledOrRejected} cancelled or rejected`}
                    >
                      {completed > 0 ? (
                        <div className="h-full bg-primary" style={{ width: `${completedPct}%` }} />
                      ) : null}
                      {activeCount > 0 ? (
                        <div className="h-full bg-blue-600" style={{ width: `${activePct}%` }} />
                      ) : null}
                      {cancelledOrRejected > 0 ? (
                        <div className="h-full bg-red-600" style={{ width: `${cancelledPct}%` }} />
                      ) : null}
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <span className="size-2 shrink-0 rounded-full bg-primary" />
                          <span className="truncate">Completed</span>
                        </span>
                        <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                          {completed}{" "}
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
                          <span className="size-2 shrink-0 rounded-full bg-red-600" />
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
                        <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={26}>
                          {statusChartData.map((entry) => (
                            <Cell key={entry.rawStatus} fill={entry.color} />
                          ))}
                          <LabelList
                            dataKey="count"
                            position="right"
                            style={{ fontSize: 12, fontWeight: 600, fill: "#0F172A" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>

            {/* Waste Category Distribution Donut Chart */}
            <div className="flex min-w-0 flex-col space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Waste category distribution
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Share of collected weight by material
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                  {categoryChartData.length}{" "}
                  {categoryChartData.length === 1 ? "stream" : "streams"}
                </span>
              </div>

              {categoryChartData.length === 0 || totalCategoryWeight === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
                  <Scale className="size-5 text-muted-foreground" strokeWidth={1.75} />
                  <p className="mt-2 text-sm text-muted-foreground">
                    No collected category data yet.
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-between gap-5 border-t border-border pt-4">
                  <div className="relative mx-auto h-52 w-full max-w-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          dataKey="weightKg"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius="62%"
                          outerRadius="88%"
                          paddingAngle={2}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        >
                          {categoryChartData.map((entry) => (
                            <Cell key={entry.category} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CategoryTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                        {totalWeight.toFixed(1)}
                      </p>
                      <p className="text-xs text-muted-foreground">total kg</p>
                    </div>
                  </div>

                  <ul className="space-y-2 border-t border-border pt-3 text-xs">
                    {categoryChartData.map((entry) => (
                      <li
                        key={entry.category}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="inline-flex min-w-0 items-center gap-2 text-foreground">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: entry.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{entry.category}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {entry.weightKg.toFixed(1)} kg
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

          {/* Full-width Category Weight Bar Chart */}
          <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Collected weight by category
                </h2>
                <p className="text-xs text-muted-foreground">
                  Actual weighed kilograms ranked from highest to lowest
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                {totalWeight.toFixed(1)} kg
              </span>
            </div>

            {categoryChartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No collected weights recorded yet.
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
                      tickFormatter={(value: number) => `${value} kg`}
                      tick={{ fontSize: 11, fill: "#475569" }}
                      axisLine={{ stroke: "#E2E8F0" }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={92}
                      tick={{ fontSize: 11, fill: "#0F172A" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{ fill: "#F1F5F9" }} content={<CategoryTooltip />} />
                    <Bar dataKey="weightKg" radius={[0, 6, 6, 0]} maxBarSize={26}>
                      {categoryChartData.map((entry, index) => (
                        <Cell
                          key={entry.category}
                          fill={index === 0 && entry.weightKg > 0 ? "#14532D" : "#94A3B8"}
                        />
                      ))}
                      <LabelList
                        dataKey="weightKg"
                        position="right"
                        formatter={(value) => `${Number(value).toFixed(1)} kg`}
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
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
        </>
      ) : null}
    </div>
  );
}
