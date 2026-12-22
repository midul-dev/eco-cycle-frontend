"use client";

import {
  ArrowLeft,
  Ban,
  CalendarCheck,
  Check,
  CreditCard,
  Loader2,
  Mail,
  Phone,
  UserCheck,
  XCircle,
} from "lucide-react";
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
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-3.5 w-44" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Button
          variant="outline"
          className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
          nativeButton={false}
          render={<Link href="/dashboard/requests" />}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          Back to my requests
        </Button>
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-700">{error ?? "Request not found"}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchRequest()}
          >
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
        <div className="min-w-0 space-y-2">
          <Link
            href="/dashboard/requests"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back to my requests
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
              {request.requestNumber}
            </h1>
            <Badge
              variant="outline"
              className={`rounded-md ${getRequestStatusClassName(request.requestStatus)}`}
            >
              {formatStatusLabel(request.requestStatus)}
            </Badge>
            <Badge
              variant="outline"
              className={`rounded-md ${getPaymentStatusClassName(request.paymentStatus)}`}
            >
              Payment: {formatStatusLabel(request.paymentStatus)}
            </Badge>
          </div>
          <p className="text-xs tabular-nums text-muted-foreground">
            Submitted on {new Date(request.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {canPay ? (
            <Button
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              onClick={() => void handlePayNow()}
              disabled={paying}
            >
              {paying ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Redirecting...
                </>
              ) : (
                <>
                  <CreditCard className="size-4" strokeWidth={1.75} />
                  {request.paymentStatus === "FAILED" ? "Retry payment" : "Pay now"}
                </>
              )}
            </Button>
          ) : null}

          {canCancel ? (
            <Button
              variant="destructive"
              className="h-10 rounded-lg px-4 text-sm font-medium"
              onClick={() => setCancelOpen(true)}
            >
              <Ban className="size-4" strokeWidth={1.75} />
              Cancel request
            </Button>
          ) : null}
        </div>
      </div>

      {/* Status Timeline */}
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold text-foreground">Request progress</h2>

        {isTerminalClosed ? (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <XCircle className="mt-0.5 size-4 shrink-0 text-red-700" strokeWidth={1.75} />
            <div className="min-w-0">
              <p className="font-semibold">
                Request {formatStatusLabel(request.requestStatus)}
              </p>
              {request.rejectionReason ? (
                <p className="mt-1">Reason: {request.rejectionReason}</p>
              ) : (
                <p className="mt-1">
                  This request is no longer active in the collection pipeline.
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground sm:hidden">
              Swipe horizontally to view all progress steps
            </p>
            <div className="overflow-x-auto pb-1">
              <ol className="flex min-w-[640px] items-center justify-between gap-2">
              {REQUEST_TIMELINE_STEPS.map((status, index) => {
                const isCompletedAll = request.requestStatus === "COMPLETED";
                const isDone = isCompletedAll || currentStepIndex > index;
                const isCurrent = !isCompletedAll && currentStepIndex === index;
                return (
                  <li key={status} className="flex flex-1 items-center gap-2 last:flex-none">
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <span
                        className={cn(
                          "flex size-8 items-center justify-center rounded-full border font-mono text-xs font-medium tabular-nums",
                          isDone
                            ? "border-primary bg-primary text-primary-foreground"
                            : isCurrent
                              ? "border-primary bg-card text-primary ring-2 ring-primary/20"
                              : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {isDone ? <Check className="size-4" strokeWidth={1.75} /> : index + 1}
                      </span>
                      <span
                        className={cn(
                          "whitespace-nowrap text-[11px] leading-tight",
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
                          "-mt-5 h-px flex-1",
                          currentStepIndex > index ? "bg-primary" : "bg-border",
                        )}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
            </div>
          </>
        )}
      </div>

      {/* Pickup Info */}
      <dl className="grid gap-4 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Service area</dt>
          <dd className="mt-1 font-medium text-foreground">
            {getServiceAreaLabel(request.serviceAreaId)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Pickup address</dt>
          <dd className="mt-1 font-medium text-foreground">{request.pickupAddress}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Preferred date</dt>
          <dd className="mt-1 font-medium tabular-nums text-foreground">
            {new Date(request.preferredDate).toLocaleDateString()}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Preferred time slot</dt>
          <dd className="mt-1 font-medium tabular-nums text-foreground">
            {request.preferredTimeSlot}
          </dd>
        </div>
        {request.additionalInstructions ? (
          <div className="min-w-0 border-t border-border pt-3 sm:col-span-2 lg:col-span-4">
            <dt className="text-xs text-muted-foreground">Additional instructions</dt>
            <dd className="mt-1 text-foreground">{request.additionalInstructions}</dd>
          </div>
        ) : null}
      </dl>

      {/* Assigned Operator */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <UserCheck className="size-4 text-muted-foreground" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-foreground">Assigned operator</h2>
        </div>

        {request.operator ? (
          <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-foreground"
                aria-hidden="true"
              >
                {request.operator.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase() ?? "")
                  .join("") || "O"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {request.operator.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {request.operator.email ? (
                    <a
                      href={`mailto:${request.operator.email}`}
                      className="inline-flex min-w-0 items-center gap-1.5 break-all transition-colors hover:text-foreground"
                    >
                      <Mail className="size-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{request.operator.email}</span>
                    </a>
                  ) : null}
                  {request.operator.phone ? (
                    <a
                      href={`tel:${request.operator.phone}`}
                      className="inline-flex items-center gap-1.5 tabular-nums transition-colors hover:text-foreground"
                    >
                      <Phone className="size-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{request.operator.phone}</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            {request.scheduledDate ? (
              <div className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
                <CalendarCheck className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <div className="tabular-nums">
                  <p className="font-medium text-foreground">
                    {new Date(request.scheduledDate).toLocaleDateString()}
                  </p>
                  {request.scheduledTimeSlot ? (
                    <p className="text-muted-foreground">{request.scheduledTimeSlot}</p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="border-t border-border pt-3 text-sm text-muted-foreground">
            {isTerminalClosed
              ? "No operator was assigned to this request."
              : "Not assigned yet — an admin will assign a field operator after reviewing your request."}
          </p>
        )}
      </div>

      {/* Items Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-foreground">Waste items</h2>
        </div>
        <div className="overflow-x-auto">
          <Table className="min-w-[540px]">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/50 hover:bg-muted/50">
                <TableHead className="px-5 py-3 text-xs font-medium text-muted-foreground">
                  Category
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Unit price
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Est. weight
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Actual weight
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                  Subtotal
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {request.items.map((item, index) => {
                const weight = item.actualWeightKg ?? item.estimatedWeightKg;
                const subtotal = weight * item.unitPrice;
                return (
                  <TableRow key={`${item.categoryId}-${index}`} className="border-border">
                    <TableCell className="px-5 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {item.wasteImage ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.wasteImage}
                            alt={item.categoryName}
                            className="size-10 shrink-0 rounded-lg border border-border object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{item.categoryName}</p>
                          {item.description ? (
                            <p className="text-xs text-muted-foreground">{item.description}</p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                      ${item.unitPrice.toFixed(2)}/kg
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                      {item.estimatedWeightKg} kg
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-foreground">
                      {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums text-foreground">
                      ${subtotal.toFixed(2)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-muted-foreground">Estimated fee: </span>
            <span className="font-medium tabular-nums text-foreground">
              ${request.estimatedFee.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Final fee: </span>
            <span className="font-semibold tabular-nums text-foreground">
              {request.finalFee !== null ? `$${request.finalFee.toFixed(2)}` : "Pending collection"}
            </span>
          </div>
        </div>
      </div>

      {/* Recycling Summary */}
      {request.items.some((item) => item.recycling?.processingStatus === "PROCESSED") ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Recycling summary</h2>
          </div>
          <div className="divide-y divide-border">
            {request.items
              .filter((item) => item.recycling?.processingStatus === "PROCESSED")
              .map((item) => {
                const recycled = item.recycling?.recyclableWeightKg ?? 0;
                const residual = item.recycling?.nonRecyclableWeightKg ?? 0;
                const totalWeight = recycled + residual;
                const recycledPct = totalWeight > 0 ? Math.round((recycled / totalWeight) * 100) : 0;

                return (
                  <div key={item.categoryId} className="space-y-3 px-5 py-4 text-sm">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{item.categoryName}</p>
                        {item.recycling?.processingNotes ? (
                          <p className="text-xs text-muted-foreground">
                            {item.recycling.processingNotes}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium tabular-nums text-emerald-800">
                          Recycled: {recycled} kg ({recycledPct}%)
                        </span>
                        <span className="rounded-md border border-border bg-muted px-2.5 py-1 font-medium tabular-nums text-foreground">
                          Non-recyclable: {residual} kg
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={`${recycled} kg recycled and ${residual} kg non-recyclable`}
                    >
                      <div className="h-full bg-primary" style={{ width: `${recycledPct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : null}

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this pickup request?</AlertDialogTitle>
            <AlertDialogDescription>
              Request {request.requestNumber} will be marked as cancelled. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep request</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void handleCancel()}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Cancel request"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
