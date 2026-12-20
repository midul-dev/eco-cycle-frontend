"use client";

import { ArrowLeft, Ban, Check, CreditCard, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import {
  CANCELLABLE_REQUEST_STATUSES,
  formatStatusLabel,
  getPaymentStatusClassName,
  getRequestStatusClassName,
  getServiceAreaLabel,
  REQUEST_TIMELINE_STEPS,
  type CollectionRequest,
} from "@/lib/request-types";

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>();
  const requestId = params.id;

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);

  const fetchRequest = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${requestId}`);
      setRequest(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load request details");
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRequest();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRequest]);

  async function handleCancel() {
    if (!request) return;
    setCancelling(true);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${request._id}/cancel`, {
        method: "PATCH",
      });
      setRequest(res.data);
      setCancelOpen(false);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel request");
    } finally {
      setCancelling(false);
    }
  }

  async function handlePayNow() {
    if (!request) return;
    setPaying(true);
    try {
      const res = await apiFetch<{ url: string; sessionId: string }>("/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ requestId: request._id }),
      });
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start checkout");
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/dashboard/requests" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Requests
        </Button>
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center space-y-3">
          <p className="text-sm text-destructive">{error ?? "Request not found"}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchRequest()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const canCancel = CANCELLABLE_REQUEST_STATUSES.has(request.requestStatus);
  const canPay =
    request.requestStatus === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID";
  const currentStepIndex = REQUEST_TIMELINE_STEPS.indexOf(request.requestStatus);
  const isTerminalClosed =
    request.requestStatus === "CANCELLED" || request.requestStatus === "REJECTED";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/dashboard/requests"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to My Requests
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">{request.requestNumber}</h1>
            <Badge
              variant="outline"
              className={getRequestStatusClassName(request.requestStatus)}
            >
              {formatStatusLabel(request.requestStatus)}
            </Badge>
            <Badge
              variant="outline"
              className={getPaymentStatusClassName(request.paymentStatus)}
            >
              Payment: {formatStatusLabel(request.paymentStatus)}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Submitted on {new Date(request.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPay ? (
            <Button
              size="sm"
              className="bg-emerald-700 text-white hover:bg-emerald-800 w-fit"
              onClick={() => void handlePayNow()}
              disabled={paying}
            >
              {paying ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Redirecting...
                </>
              ) : (
                <>
                  <CreditCard className="size-4" />
                  {request.paymentStatus === "FAILED" ? "Retry Payment" : "Pay Now"}
                </>
              )}
            </Button>
          ) : null}

          {canCancel ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelOpen(true)}
              className="w-fit"
            >
              <Ban className="size-4" />
              Cancel Request
            </Button>
          ) : null}
        </div>
      </div>

      {/* Status Timeline */}
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">Request Progress</h2>

        {isTerminalClosed ? (
          <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-900">
            <XCircle className="mt-0.5 size-5 shrink-0 text-rose-700" />
            <div>
              <p className="font-semibold">
                Request {formatStatusLabel(request.requestStatus)}
              </p>
              {request.rejectionReason ? (
                <p className="mt-1 text-rose-800">Reason: {request.rejectionReason}</p>
              ) : (
                <p className="mt-1 text-rose-800">
                  This request is no longer active in the collection pipeline.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <ol className="flex min-w-[640px] items-center justify-between gap-2">
              {REQUEST_TIMELINE_STEPS.map((status, index) => {
                const isDone = currentStepIndex > index;
                const isCurrent = currentStepIndex === index;
                return (
                  <li key={status} className="flex flex-1 items-center gap-2 last:flex-none">
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <span
                        className={cn(
                          "flex size-8 items-center justify-center rounded-full border text-xs font-semibold",
                          isDone
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : isCurrent
                              ? "border-emerald-700 bg-emerald-50 text-emerald-800 ring-4 ring-emerald-100"
                              : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {isDone ? <Check className="size-4" /> : index + 1}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] leading-tight whitespace-nowrap",
                          isCurrent || isDone
                            ? "font-medium text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatStatusLabel(status)}
                      </span>
                    </div>
                    {index < REQUEST_TIMELINE_STEPS.length - 1 ? (
                      <div
                        className={cn(
                          "h-0.5 flex-1 -mt-5",
                          currentStepIndex > index ? "bg-emerald-700" : "bg-border",
                        )}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {/* Pickup Info */}
      <div className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Service Area</p>
          <p className="mt-0.5 font-medium">{getServiceAreaLabel(request.serviceAreaId)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Pickup Address</p>
          <p className="mt-0.5 font-medium">{request.pickupAddress}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Preferred Date</p>
          <p className="mt-0.5 font-medium">
            {new Date(request.preferredDate).toLocaleDateString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Preferred Time Slot</p>
          <p className="mt-0.5 font-medium">{request.preferredTimeSlot}</p>
        </div>
        {request.additionalInstructions ? (
          <div className="sm:col-span-2 lg:col-span-4 border-t pt-3">
            <p className="text-xs text-muted-foreground">Additional Instructions</p>
            <p className="mt-0.5">{request.additionalInstructions}</p>
          </div>
        ) : null}
      </div>

      {/* Items Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold">Waste Items</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Unit Price</TableHead>
              <TableHead>Estimated Wt.</TableHead>
              <TableHead>Actual Wt.</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {request.items.map((item, index) => {
              const weight = item.actualWeightKg ?? item.estimatedWeightKg;
              const subtotal = weight * item.unitPrice;
              return (
                <TableRow key={`${item.categoryId}-${index}`}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {item.wasteImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.wasteImage}
                          alt={item.categoryName}
                          className="size-10 rounded-lg border object-cover shrink-0"
                        />
                      ) : null}
                      <div>
                        <p className="font-medium">{item.categoryName}</p>
                        {item.description ? (
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>${item.unitPrice.toFixed(2)}/kg</TableCell>
                  <TableCell>{item.estimatedWeightKg} kg</TableCell>
                  <TableCell>
                    {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">${subtotal.toFixed(2)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-2 border-t bg-muted/30 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-muted-foreground">Estimated Fee: </span>
            <span className="font-semibold">${request.estimatedFee.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Final Fee: </span>
            <span className="font-semibold text-emerald-800">
              {request.finalFee !== null ? `$${request.finalFee.toFixed(2)}` : "Pending collection"}
            </span>
          </div>
        </div>
      </div>

      {/* Recycling Summary */}
      {request.items.some((item) => item.recycling?.processingStatus === "PROCESSED") ? (
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="border-b px-5 py-3.5">
            <h2 className="text-sm font-semibold">Recycling Summary</h2>
          </div>
          <div className="divide-y">
            {request.items
              .filter((item) => item.recycling?.processingStatus === "PROCESSED")
              .map((item) => (
                <div
                  key={item.categoryId}
                  className="flex flex-col gap-2 px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">{item.categoryName}</p>
                    {item.recycling?.processingNotes ? (
                      <p className="text-xs text-muted-foreground">
                        {item.recycling.processingNotes}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 border border-emerald-200">
                      Recycled: {item.recycling?.recyclableWeightKg ?? 0} kg
                    </span>
                    <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-medium text-zinc-700 border border-zinc-200">
                      Non-Recyclable: {item.recycling?.nonRecyclableWeightKg ?? 0} kg
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this pickup request?</AlertDialogTitle>
            <AlertDialogDescription>
              Request {request.requestNumber} will be marked as Cancelled. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep Request</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void handleCancel()}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Yes, Cancel Request"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
