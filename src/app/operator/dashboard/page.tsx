"use client";

import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Scale,
  Truck,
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

  const cards = data
    ? [
        { label: "Total Assigned", value: String(data.summary.totalAssigned), icon: ClipboardList },
        { label: "New / Approved", value: String(data.summary.newAssigned), icon: Inbox },
        { label: "Scheduled", value: String(data.summary.scheduled), icon: CalendarCheck },
        { label: "Collected / Paid", value: String(data.summary.collected), icon: Truck },
        { label: "Completed", value: String(data.summary.completed), icon: CheckCircle2 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Operator Overview</h1>
          <p className="text-sm text-muted-foreground">
            Live workload metrics and collected weight distribution.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/operator/recycling" />}
          >
            Recycling Queue
          </Button>
          <Button
            className="bg-emerald-700 text-white hover:bg-emerald-800"
            nativeButton={false}
            render={<Link href="/operator/requests" />}
          >
            Assigned Requests
          </Button>
        </div>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-xl border bg-card p-5 space-y-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-semibold tracking-tight">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 flex items-center gap-4">
            <span className="flex size-11 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Scale className="size-5" />
            </span>
            <div>
              <p className="text-xs text-emerald-800">Total Waste Collected</p>
              <p className="text-2xl font-semibold text-emerald-950">
                {data.summary.totalCollectedWeight} kg
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Collection Stats by Status</h2>
              {data.statusOverview.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No assigned requests yet.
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

            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Collected Weight by Category (kg)</h2>
              {data.categoryDistribution.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No collected weights recorded yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categoryDistribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="weightKg" fill="#0f766e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
