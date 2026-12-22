"use client";

import { CheckCircle2, Loader2, Recycle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import {
  getServiceAreaLabel,
  type CollectionRequest,
  type CollectionRequestItem,
} from "@/lib/request-types";

interface RecyclingCenterOption {
  _id: string;
  name: string;
  city: string;
}

interface ItemDraft {
  recyclableWeightKg: string;
  nonRecyclableWeightKg: string;
  recyclingCenterId: string;
  processingNotes: string;
}

function getDraftKey(requestId: string, categoryId: string): string {
  return `${requestId}:${categoryId}`;
}

function buildInitialDraft(item: CollectionRequestItem): ItemDraft {
  const actual = item.actualWeightKg ?? 0;
  const isProcessed = item.recycling?.processingStatus === "PROCESSED";
  return {
    recyclableWeightKg: isProcessed
      ? String(item.recycling?.recyclableWeightKg ?? 0)
      : String(actual),
    nonRecyclableWeightKg: isProcessed
      ? String(item.recycling?.nonRecyclableWeightKg ?? 0)
      : "0",
    recyclingCenterId: item.recycling?.recyclingCenterId ?? "",
    processingNotes: item.recycling?.processingNotes ?? "",
  };
}

export default function OperatorRecyclingPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [centers, setCenters] = useState<RecyclingCenterOption[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, centerRes] = await Promise.all([
        apiFetch<CollectionRequest[]>("/requests?status=PAID&limit=50", { cache: "no-store" }),
        apiFetch<RecyclingCenterOption[]>("/recycling-centers", { cache: "no-store" }),
      ]);

      setRequests(reqRes.data);
      setCenters(centerRes.data);

      const nextDrafts: Record<string, ItemDraft> = {};
      for (const req of reqRes.data) {
        for (const item of req.items) {
          nextDrafts[getDraftKey(req._id, item.categoryId)] = buildInitialDraft(item);
        }
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load paid requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function updateDraft(key: string, patch: Partial<ItemDraft>) {
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  }

  async function handleSaveItem(requestId: string, item: CollectionRequestItem) {
    const key = getDraftKey(requestId, item.categoryId);
    const draft = drafts[key];
    if (!draft) return;

    const recyclable = Number(draft.recyclableWeightKg);
    const nonRecyclable = Number(draft.nonRecyclableWeightKg);
    const actual = item.actualWeightKg ?? 0;

    if (!Number.isFinite(recyclable) || recyclable < 0) {
      toast.error("Enter a valid recyclable weight (0 or greater)");
      return;
    }
    if (!Number.isFinite(nonRecyclable) || nonRecyclable < 0) {
      toast.error("Enter a valid non-recyclable weight (0 or greater)");
      return;
    }
    if (Math.abs(recyclable + nonRecyclable - actual) > 0.001) {
      toast.error(
        `Recyclable (${recyclable} kg) + Non-recyclable (${nonRecyclable} kg) must equal actual weight (${actual} kg)`,
      );
      return;
    }

    setSavingKey(key);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${requestId}/recycling`, {
        method: "PATCH",
        body: JSON.stringify({
          itemCategoryId: item.categoryId,
          recyclableWeightKg: recyclable,
          nonRecyclableWeightKg: nonRecyclable,
          recyclingCenterId: draft.recyclingCenterId || undefined,
          processingNotes: draft.processingNotes,
        }),
      });
      toast.success(res.message);
      setRequests((prev) =>
        prev.map((req) => (req._id === requestId ? res.data : req)),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save recycling record");
    } finally {
      setSavingKey(null);
    }
  }

  async function handleComplete(requestId: string) {
    setCompletingId(requestId);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${requestId}/complete`, {
        method: "PATCH",
      });
      toast.success(res.message);
      setRequests((prev) => prev.filter((req) => req._id !== requestId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to complete request");
    } finally {
      setCompletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Recycling processing
        </h1>
        <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">
          Sort collected items from paid requests into recyclable and non-recyclable weights. Once
          all items are processed, mark the request as completed.
        </p>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void loadData()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="flex items-center justify-between gap-4 border-b border-border bg-muted/40 px-5 py-4">
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-3.5 w-48" />
                </div>
                <Skeleton className="h-10 w-40 rounded-lg" />
              </div>
              <div className="space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <Recycle className="mx-auto size-5 text-muted-foreground" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-foreground">
            No paid requests waiting for sorting
          </h2>
          <p className="text-sm text-muted-foreground">
            Requests appear here automatically after customers complete payment.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((request) => {
            const processedCount = request.items.filter(
              (item) => item.recycling?.processingStatus === "PROCESSED",
            ).length;
            const allProcessed =
              request.items.length > 0 && processedCount === request.items.length;

            return (
              <section
                key={request._id}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="flex flex-col gap-3 border-b border-border bg-muted/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/operator/requests/${request._id}`}
                        className="rounded-sm font-mono text-base font-semibold tabular-nums text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {request.requestNumber}
                      </Link>
                      <Badge
                        variant="outline"
                        className="rounded-md border-emerald-200 bg-emerald-50 text-emerald-800"
                      >
                        Paid
                      </Badge>
                      <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                        {processedCount}/{request.items.length} processed
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {request.customer?.name ?? "Customer"} ·{" "}
                      {getServiceAreaLabel(request.serviceAreaId)}
                    </p>
                  </div>

                  <Button
                    className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    disabled={!allProcessed || completingId === request._id}
                    onClick={() => void handleComplete(request._id)}
                  >
                    {completingId === request._id ? (
                      <>
                        <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                        Completing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" strokeWidth={1.75} />
                        Mark as completed
                      </>
                    )}
                  </Button>
                </div>

                <div className="divide-y divide-border">
                  {request.items.map((item) => {
                    const key = getDraftKey(request._id, item.categoryId);
                    const draft = drafts[key] ?? buildInitialDraft(item);
                    const isProcessed = item.recycling?.processingStatus === "PROCESSED";
                    const actual = item.actualWeightKg ?? 0;
                    const recRaw = Number(draft.recyclableWeightKg);
                    const nonRecRaw = Number(draft.nonRecyclableWeightKg);
                    const recVal = Number.isFinite(recRaw) && recRaw >= 0 ? recRaw : 0;
                    const nonRecVal = Number.isFinite(nonRecRaw) && nonRecRaw >= 0 ? nonRecRaw : 0;
                    const sum = recVal + nonRecVal;
                    const sumMatches =
                      Number.isFinite(recRaw) &&
                      recRaw >= 0 &&
                      Number.isFinite(nonRecRaw) &&
                      nonRecRaw >= 0 &&
                      Math.abs(sum - actual) <= 0.001;
                    const barBase = Math.max(actual, sum, 0.001);
                    const recBarPct = Math.min(100, (recVal / barBase) * 100);
                    const nonRecBarPct = Math.min(100 - recBarPct, (nonRecVal / barBase) * 100);

                    return (
                      <div key={key} className="space-y-4 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-foreground">
                              {item.categoryName}
                            </h3>
                            <p className="text-xs tabular-nums text-muted-foreground">
                              Actual collected weight:{" "}
                              <span className="font-medium text-foreground">
                                {actual.toFixed(1)} kg
                              </span>
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={
                              isProcessed
                                ? "rounded-md border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "rounded-md border-amber-200 bg-amber-50 text-amber-800"
                            }
                          >
                            {isProcessed ? "Processed" : "Pending"}
                          </Badge>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                          <div className="min-w-0 space-y-1.5">
                            <Label
                              htmlFor={`rec-${key}`}
                              className="text-sm font-medium text-foreground"
                            >
                              Recyclable weight (kg)
                            </Label>
                            <Input
                              id={`rec-${key}`}
                              type="number"
                              step="0.1"
                              min="0"
                              className="h-10 rounded-lg border-input bg-card tabular-nums"
                              value={draft.recyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(key, { recyclableWeightKg: e.target.value })
                              }
                            />
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <Label
                              htmlFor={`nonrec-${key}`}
                              className="text-sm font-medium text-foreground"
                            >
                              Non-recyclable weight (kg)
                            </Label>
                            <Input
                              id={`nonrec-${key}`}
                              type="number"
                              step="0.1"
                              min="0"
                              className="h-10 rounded-lg border-input bg-card tabular-nums"
                              value={draft.nonRecyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(key, { nonRecyclableWeightKg: e.target.value })
                              }
                            />
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <Label
                              htmlFor={`center-${key}`}
                              className="text-sm font-medium text-foreground"
                            >
                              Recycling center
                            </Label>
                            <select
                              id={`center-${key}`}
                              value={draft.recyclingCenterId}
                              onChange={(e) =>
                                updateDraft(key, { recyclingCenterId: e.target.value })
                              }
                              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                            >
                              <option value="">Select center (optional)</option>
                              {centers.map((center) => (
                                <option key={center._id} value={center._id}>
                                  {center.name} ({center.city})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`notes-${key}`}
                            className="text-sm font-medium text-foreground"
                          >
                            Processing notes (optional)
                          </Label>
                          <Textarea
                            id={`notes-${key}`}
                            rows={2}
                            className="rounded-lg border-input bg-card"
                            placeholder="Sorting quality notes or remarks"
                            value={draft.processingNotes}
                            onChange={(e) =>
                              updateDraft(key, { processingNotes: e.target.value })
                            }
                          />
                        </div>

                        {/* Live Reconciliation Bar */}
                        <div className="space-y-2 border-t border-border pt-4">
                          <div
                            className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                            role="img"
                            aria-label={`Recyclable ${recVal.toFixed(2)} kg and non-recyclable ${nonRecVal.toFixed(2)} kg out of ${actual.toFixed(2)} kg`}
                          >
                            {sumMatches ? (
                              <>
                                <div
                                  className="h-full bg-primary"
                                  style={{ width: `${recBarPct}%` }}
                                />
                                <div
                                  className="h-full bg-slate-400"
                                  style={{ width: `${nonRecBarPct}%` }}
                                />
                              </>
                            ) : (
                              <div
                                className="h-full bg-red-600"
                                style={{ width: `${Math.min(100, (sum / barBase) * 100)}%` }}
                              />
                            )}
                          </div>

                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <p
                              className={`text-xs font-medium tabular-nums ${
                                sumMatches ? "text-muted-foreground" : "text-red-700"
                              }`}
                            >
                              Total: {sum.toFixed(2)} / {actual.toFixed(2)} kg ·{" "}
                              {sumMatches
                                ? "matches actual weight"
                                : "must equal actual collected weight"}
                            </p>
                            <Button
                              variant={isProcessed ? "outline" : "default"}
                              className={
                                isProcessed
                                  ? "h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                  : "h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                              }
                              disabled={!sumMatches || savingKey === key}
                              onClick={() => void handleSaveItem(request._id, item)}
                            >
                              {savingKey === key ? (
                                <>
                                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                                  Saving...
                                </>
                              ) : isProcessed ? (
                                "Update record"
                              ) : (
                                "Save and mark processed"
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
