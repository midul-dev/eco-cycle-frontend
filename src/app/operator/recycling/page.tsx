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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recycling Processing</h1>
        <p className="text-sm text-muted-foreground">
          Sort collected items from PAID requests into recyclable and non-recyclable weights. Once
          all items are processed, mark the request as completed.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center space-y-2">
          <Recycle className="mx-auto size-8 text-emerald-700/70" />
          <h2 className="text-base font-semibold">No PAID requests waiting for sorting</h2>
          <p className="text-sm text-muted-foreground">
            Requests appear here automatically after customers complete payment.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((request) => {
            const allProcessed = request.items.every(
              (item) => item.recycling?.processingStatus === "PROCESSED",
            );

            return (
              <section key={request._id} className="rounded-xl border bg-card overflow-hidden">
                <div className="flex flex-col gap-3 border-b bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/operator/requests/${request._id}`}
                        className="text-base font-semibold hover:underline"
                      >
                        {request.requestNumber}
                      </Link>
                      <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50">
                        PAID
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {request.customer?.name ?? "Customer"} ·{" "}
                      {getServiceAreaLabel(request.serviceAreaId)}
                    </p>
                  </div>

                  <Button
                    className="bg-emerald-700 text-white hover:bg-emerald-800 w-fit"
                    disabled={!allProcessed || completingId === request._id}
                    onClick={() => void handleComplete(request._id)}
                  >
                    {completingId === request._id ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Completing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" />
                        Mark as Completed
                      </>
                    )}
                  </Button>
                </div>

                <div className="divide-y">
                  {request.items.map((item) => {
                    const key = getDraftKey(request._id, item.categoryId);
                    const draft = drafts[key] ?? buildInitialDraft(item);
                    const isProcessed = item.recycling?.processingStatus === "PROCESSED";
                    const actual = item.actualWeightKg ?? 0;
                    const recVal = Number(draft.recyclableWeightKg);
                    const nonRecVal = Number(draft.nonRecyclableWeightKg);
                    const sum =
                      (Number.isFinite(recVal) ? recVal : 0) +
                      (Number.isFinite(nonRecVal) ? nonRecVal : 0);
                    const sumMatches = Math.abs(sum - actual) <= 0.001;

                    return (
                      <div key={key} className="p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-sm">{item.categoryName}</h3>
                            <p className="text-xs text-muted-foreground">
                              Actual collected weight:{" "}
                              <strong className="text-foreground">{actual} kg</strong>
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={
                              isProcessed
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }
                          >
                            {isProcessed ? "PROCESSED" : "PENDING"}
                          </Badge>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                          <div className="space-y-1.5">
                            <Label htmlFor={`rec-${key}`}>Recyclable Weight (kg)</Label>
                            <Input
                              id={`rec-${key}`}
                              type="number"
                              step="0.1"
                              min="0"
                              value={draft.recyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(key, { recyclableWeightKg: e.target.value })
                              }
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor={`nonrec-${key}`}>Non-Recyclable Weight (kg)</Label>
                            <Input
                              id={`nonrec-${key}`}
                              type="number"
                              step="0.1"
                              min="0"
                              value={draft.nonRecyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(key, { nonRecyclableWeightKg: e.target.value })
                              }
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor={`center-${key}`}>Recycling Center</Label>
                            <select
                              id={`center-${key}`}
                              value={draft.recyclingCenterId}
                              onChange={(e) =>
                                updateDraft(key, { recyclingCenterId: e.target.value })
                              }
                              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                            >
                              <option value="">Optional center...</option>
                              {centers.map((center) => (
                                <option key={center._id} value={center._id}>
                                  {center.name} ({center.city})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`notes-${key}`}>Processing Notes (optional)</Label>
                          <Textarea
                            id={`notes-${key}`}
                            rows={2}
                            placeholder="Sorting quality notes or remarks"
                            value={draft.processingNotes}
                            onChange={(e) =>
                              updateDraft(key, { processingNotes: e.target.value })
                            }
                          />
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <p
                            className={`text-xs font-medium ${
                              sumMatches ? "text-emerald-700" : "text-destructive"
                            }`}
                          >
                            Sum: {sum.toFixed(2)} kg / {actual.toFixed(2)} kg{" "}
                            {sumMatches ? "(matches actual weight)" : "(must equal actual weight)"}
                          </p>
                          <Button
                            size="sm"
                            variant={isProcessed ? "outline" : "default"}
                            className={
                              isProcessed ? "" : "bg-emerald-700 text-white hover:bg-emerald-800"
                            }
                            disabled={!sumMatches || savingKey === key}
                            onClick={() => void handleSaveItem(request._id, item)}
                          >
                            {savingKey === key ? (
                              <>
                                <Loader2 className="size-3.5 animate-spin" />
                                Saving...
                              </>
                            ) : isProcessed ? (
                              "Update Recycling Record"
                            ) : (
                              "Save & Mark Processed"
                            )}
                          </Button>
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
