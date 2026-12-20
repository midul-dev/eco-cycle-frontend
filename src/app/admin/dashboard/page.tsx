"use client";

import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Recycle,
  Scale,
  Truck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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

const PIE_COLORS = ["#047857", "#94a3b8"];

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

  const cards = data
    ? [
        { label: "Total Customers", value: String(data.summary.totalCustomers), icon: Users },
        { label: "Total Operators", value: String(data.summary.totalOperators), icon: Truck },
        { label: "Total Requests", value: String(data.summary.totalRequests), icon: ClipboardList },
        { label: "Pending", value: String(data.summary.pendingRequests), icon: Clock },
        { label: "Scheduled", value: String(data.summary.scheduledRequests), icon: CalendarCheck },
        { label: "Completed", value: String(data.summary.completedRequests), icon: CheckCircle2 },
        { label: "Waste Collected", value: `${data.summary.totalWasteCollected} kg`, icon: Scale },
        { label: "Recycled Waste", value: `${data.summary.totalRecycledWaste} kg`, icon: Recycle },
        { label: "Total Revenue", value: `$${data.summary.totalRevenue.toFixed(2)}`, icon: DollarSign },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Real-time MongoDB aggregation analytics across collections, revenue, and recycling.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void fetchAnalytics()}>
          Refresh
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
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </div>
      ) : data ? (
        <>
          {/* 9 Summary Cards */}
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

          {/* Row 1: Monthly Requests & Monthly Revenue */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Monthly Collection Requests</h2>
              {data.monthlyTrends.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">No request data yet.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="requests" fill="#047857" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Monthly Revenue ($)</h2>
              {data.monthlyTrends.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">No revenue data yet.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#0f766e"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Waste Category Distribution & Recycled vs Non-Recycled */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Collected Waste by Category (kg)</h2>
              {data.categoryWaste.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No collected waste data yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categoryWaste}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="weightKg" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Recycled vs Non-Recycled Waste (kg)</h2>
              {data.recycledVsNonRecycled.every((item) => item.value === 0) ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No processed recycling data yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.recycledVsNonRecycled}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={88}
                        label
                      >
                        {data.recycledVsNonRecycled.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Area-wise Stats, Recycling Center Performance, Status Distribution */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Area-wise Collection Statistics</h2>
              {data.areaStats.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No area statistics yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.areaStats}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="area" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="requests" name="Requests" fill="#047857" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="weightKg" name="Weight (kg)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold">Recycling Center Performance (kg)</h2>
              {data.recyclingCenterPerformance.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No center processing data yet.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.recyclingCenterPerformance}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="center" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="recycledWeightKg" name="Recycled (kg)" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold">Request Status Distribution</h2>
            {data.statusDistribution.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No status data yet.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.statusDistribution.map((row) => ({
                      status: formatStatusLabel(row.status),
                      count: row.count,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#166534" radius={[6, 6, 0, 0]} />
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
