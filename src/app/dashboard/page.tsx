"use client";

import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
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

function getStatusColor(status: string): string {
  return STATUS_COLOR[status] ?? "#64748B";
}

function getSharePct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

function shortRequestId(requestNumber: string): string {
  const parts = requestNumber.split("-");
  const tail = parts[parts.length - 1];
  return tail ? `#${tail}` : requestNumber;
}

interface StatusChartDatum {
  rawStatus: string;
  label: string;
  count: number;
  sharePct: number;
  color: string;
}

interface StatusTooltipPayloadItem {
  payload?: StatusChartDatum;
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: StatusTooltipPayloadItem[];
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

interface FeeChartDatum {
  label: string;
  requestNumber: string;
  estimated: number;
  final: number;
  diff: number;
}

interface FeeTooltipPayloadItem {
  payload?: FeeChartDatum;
}

function FeeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: FeeTooltipPayloadItem[];
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  const diffLabel =
    datum.diff === 0
      ? "Matched estimate"
      : `${datum.diff > 0 ? "+" : "-"}$${Math.abs(datum.diff).toFixed(2)} vs estimate`;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold tabular-nums text-foreground">{datum.requestNumber}</p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <p className="flex items-center justify-between gap-4 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-slate-400" aria-hidden="true" />
            Estimated
          </span>
          <span className="font-medium text-foreground">${datum.estimated.toFixed(2)}</span>
        </p>
        <p className="flex items-center justify-between gap-4 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            Final weighed
          </span>
          <span className="font-medium text-foreground">${datum.final.toFixed(2)}</span>
        </p>
      </div>
      <p className="mt-1.5 border-t border-border pt-1.5 tabular-nums text-muted-foreground">
        {diffLabel}
      </p>
    </div>
  );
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

  const summary = data?.summary;
  const total = summary?.totalRequests ?? 0;
  const pending = summary?.pendingRequests ?? 0;
  const scheduled = summary?.scheduledRequests ?? 0;
  const completed = summary?.completedRequests ?? 0;

  const statusCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data?.statusOverview ?? []) {
      map.set(row.status, row.count);
    }
    return map;
  }, [data]);

  const cancelledOrRejected =
    (statusCounts.get("CANCELLED") ?? 0) + (statusCounts.get("REJECTED") ?? 0);
  const inProgressCount = Math.max(0, total - completed - cancelledOrRejected);
  const otherActive = Math.max(0, total - pending - scheduled - completed - cancelledOrRejected);

  const pendingPct = getSharePct(pending, total);
  const scheduledPct = getSharePct(scheduled, total);
  const completedPct = getSharePct(completed, total);
  const cancelledPct = getSharePct(cancelledOrRejected, total);
  const inProgressPct = getSharePct(inProgressCount, total);
  const otherActivePct = Math.max(
    0,
    100 - pendingPct - scheduledPct - completedPct - cancelledPct,
  );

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
        sharePct: getSharePct(row.count, total),
        color: getStatusColor(row.status),
      }));
  }, [data, total]);

  const feeComparisonData = useMemo<FeeChartDatum[]>(() => {
    const recent = data?.recentRequests ?? [];
    return [...recent]
      .filter((req): req is CollectionRequest & { finalFee: number } => req.finalFee !== null)
      .reverse()
      .map((req) => ({
        label: shortRequestId(req.requestNumber),
        requestNumber: req.requestNumber,
        estimated: Number(req.estimatedFee.toFixed(2)),
        final: Number(req.finalFee.toFixed(2)),
        diff: Math.round((req.finalFee - req.estimatedFee) * 100) / 100,
      }));
  }, [data]);

  const totalFeeDiff = useMemo(() => {
    if (feeComparisonData.length === 0) return null;
    const sumEst = feeComparisonData.reduce((acc, r) => acc + r.estimated, 0);
    const sumFinal = feeComparisonData.reduce((acc, r) => acc + r.final, 0);
    return Math.round((sumFinal - sumEst) * 100) / 100;
  }, [feeComparisonData]);

  const hasCollectedWeight = (summary?.totalWasteCollected ?? 0) > 0;
  const hasPaidAmount = (summary?.totalAmountPaid ?? 0) > 0;
  const statusChartHeight = Math.max(220, statusChartData.length * 44 + 24);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Customer overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live summary of your pickups, weighed waste, and verified payments.
          </p>
        </div>
        <Button
          className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          nativeButton={false}
          render={<Link href="/dashboard/request-pickup" />}
        >
          <CalendarPlus className="size-4" strokeWidth={1.75} />
          Request pickup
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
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
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3.5 w-64" />
              </div>
              <Skeleton className="h-2.5 w-full rounded-full" />
              <Skeleton className="h-56 w-full rounded-lg" />
            </div>
            <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-56" />
              </div>
              <Skeleton className="h-72 w-full rounded-lg" />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-5 w-36" />
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4 border-t border-border py-3"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-6 w-24 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Total Requests with Distinct Outcome Bar */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Total requests</p>
                <ClipboardList
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {total}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div
                  className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Request breakdown: ${completed} completed, ${scheduled} scheduled, ${pending} pending, ${cancelledOrRejected} cancelled or rejected`}
                >
                  {completed > 0 ? (
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${completedPct}%` }}
                    />
                  ) : null}
                  {scheduled > 0 ? (
                    <div
                      className="h-full bg-blue-600"
                      style={{ width: `${scheduledPct}%` }}
                    />
                  ) : null}
                  {pending > 0 ? (
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${pendingPct}%` }}
                    />
                  ) : null}
                  {otherActive > 0 ? (
                    <div
                      className="h-full bg-teal-600"
                      style={{ width: `${otherActivePct}%` }}
                    />
                  ) : null}
                  {cancelledOrRejected > 0 ? (
                    <div
                      className="h-full bg-red-600"
                      style={{ width: `${cancelledPct}%` }}
                    />
                  ) : null}
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {total > 0
                    ? `${completed} done · ${inProgressCount} active · ${cancelledOrRejected} cancelled`
                    : "No requests submitted yet"}
                </p>
              </div>
            </div>

            {/* Pending Requests */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <Clock className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {pending}
              </p>
              <div className="mt-auto space-y-2 pt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${pendingPct}%` }}
                  />
                </div>
                <p className="truncate text-xs tabular-nums text-muted-foreground">
                  {pendingPct}% of total requests
                </p>
              </div>
            </div>

            {/* Scheduled Pickups */}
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
                  {scheduledPct}% of total requests
                </p>
              </div>
            </div>

            {/* Completed Requests */}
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

            {/* Waste Collected */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Waste collected</p>
                <Scale className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {summary.totalWasteCollected.toFixed(1)}
                <span className="ml-1.5 text-base font-medium text-muted-foreground">kg</span>
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
                <span className="truncate">
                  {hasCollectedWeight
                    ? "Verified operator weight"
                    : "Awaiting first collection"}
                </span>
                <Link
                  href="/dashboard/requests"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Requests
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            {/* Total Paid */}
            <div className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">Total paid</p>
                <CreditCard
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                ${summary.totalAmountPaid.toFixed(2)}
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
                <span className="truncate">
                  {hasPaidAmount
                    ? "Confirmed via Stripe Checkout"
                    : "No payments recorded yet"}
                </span>
                <Link
                  href="/dashboard/payments"
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  History
                  <ArrowRight className="size-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </div>

          {/* Charts & Data Comparison */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Color-coded Horizontal Request Status Chart */}
            <div className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Request status breakdown
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Count of requests across each workflow stage
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                  {total} total
                </span>
              </div>

              {statusChartData.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No requests submitted yet.
                </p>
              ) : (
                <>
                  {/* Outcome Comparison Strip */}
                  <div className="space-y-2 border-t border-border pt-4">
                    <div
                      className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={`Outcomes: ${completed} completed, ${inProgressCount} in progress, ${cancelledOrRejected} cancelled or rejected`}
                    >
                      {completed > 0 ? (
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${completedPct}%` }}
                        />
                      ) : null}
                      {inProgressCount > 0 ? (
                        <div
                          className="h-full bg-blue-600"
                          style={{ width: `${inProgressPct}%` }}
                        />
                      ) : null}
                      {cancelledOrRejected > 0 ? (
                        <div
                          className="h-full bg-red-600"
                          style={{ width: `${cancelledPct}%` }}
                        />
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
                          <span className="truncate">In progress</span>
                        </span>
                        <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                          {inProgressCount}{" "}
                          <span className="font-normal text-muted-foreground">
                            ({inProgressPct}%)
                          </span>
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
                        margin={{ top: 4, right: 28, left: 0, bottom: 4 }}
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
                        <Tooltip
                          cursor={{ fill: "#F1F5F9" }}
                          content={<StatusTooltip />}
                        />
                        <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={24}>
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

            {/* Estimated vs Final Fee Comparison */}
            <div className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Estimated vs final fee
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Recent weighed pickups compared to upfront estimate
                  </p>
                </div>
                {totalFeeDiff !== null ? (
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${
                      totalFeeDiff <= 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {totalFeeDiff === 0
                      ? "On estimate"
                      : `${totalFeeDiff > 0 ? "+" : "-"}$${Math.abs(totalFeeDiff).toFixed(2)} net`}
                  </span>
                ) : null}
              </div>

              {feeComparisonData.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
                  <Scale className="size-5 text-muted-foreground" strokeWidth={1.75} />
                  <p className="mt-2.5 text-sm font-medium text-foreground">
                    No weighed pickups yet
                  </p>
                  <p className="mt-1 max-w-[30ch] text-xs leading-relaxed text-muted-foreground">
                    Estimate vs final fee comparison appears once an operator records actual weight.
                  </p>
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={feeComparisonData}
                      margin={{ top: 8, right: 8, left: -12, bottom: 4 }}
                      barGap={4}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(value: number) => `$${value}`}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#F1F5F9" }} content={<FeeTooltip />} />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                      />
                      <Bar
                        dataKey="estimated"
                        name="Estimated"
                        fill="#94A3B8"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={22}
                      />
                      <Bar
                        dataKey="final"
                        name="Final weighed"
                        fill="#14532D"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Recent Requests */}
          <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Recent requests
              </h2>
              <Link
                href="/dashboard/requests"
                className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                View all
                <ArrowRight className="size-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            {data.recentRequests.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                You haven&apos;t submitted any pickup requests yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.recentRequests.map((req) => (
                  <Link
                    key={req._id}
                    href={`/dashboard/requests/${req._id}`}
                    className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium tabular-nums text-foreground">
                        {req.requestNumber}
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {new Date(req.createdAt).toLocaleDateString()} · $
                        {(req.finalFee ?? req.estimatedFee).toFixed(2)}{" "}
                        {req.finalFee !== null ? "final fee" : "estimated"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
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
        </>
      ) : null}
    </div>
  );
}
