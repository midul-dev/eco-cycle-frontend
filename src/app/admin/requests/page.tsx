"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import {
  formatStatusLabel,
  getPaymentStatusClassName,
  getRequestStatusClassName,
  getServiceAreaLabel,
  PAYMENT_STATUS_OPTIONS,
  REQUEST_STATUS_OPTIONS,
  type CollectionRequest,
  type PaymentStatus,
  type RequestStatus,
} from "@/lib/request-types";

interface OperatorOption {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  assignedRequestCount: number;
}

const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(3, "Enter a clear rejection reason (at least 3 characters)")
    .max(500, "Rejection reason must be 500 characters or fewer"),
});

type RejectFormValues = z.infer<typeof rejectSchema>;

const PAGE_LIMIT = 10;

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [operators, setOperators] = useState<OperatorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "">("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | "">("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [detailTarget, setDetailTarget] = useState<CollectionRequest | null>(null);
  const [approveTarget, setApproveTarget] = useState<CollectionRequest | null>(null);
  const [reassignTarget, setReassignTarget] = useState<CollectionRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CollectionRequest | null>(null);

  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const rejectForm = useForm<RejectFormValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { rejectionReason: "" },
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter) params.set("status", statusFilter);
      if (paymentFilter) params.set("paymentStatus", paymentFilter);
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", String(PAGE_LIMIT));

      const res = await apiFetch<CollectionRequest[]>(`/requests?${params.toString()}`);
      setRequests(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load collection requests");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, paymentFilter, sort, page]);

  const fetchOperators = useCallback(async () => {
    try {
      const res = await apiFetch<OperatorOption[]>("/operators");
      setOperators(res.data);
    } catch {
      // Handled gracefully inside dialog if empty
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRequests();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRequests]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchOperators();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchOperators]);

  const activeOperators = useMemo(
    () => operators.filter((op) => op.isActive),
    [operators],
  );

  const reassignableOperators = useMemo(() => {
    if (!reassignTarget) return activeOperators;
    return activeOperators.filter((op) => op.id !== reassignTarget.operatorId);
  }, [activeOperators, reassignTarget]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  function openApprove(request: CollectionRequest) {
    setSelectedOperatorId("");
    setApproveTarget(request);
  }

  function openReassign(request: CollectionRequest) {
    setSelectedOperatorId("");
    setReassignTarget(request);
  }

  function openReject(request: CollectionRequest) {
    rejectForm.reset({ rejectionReason: "" });
    setRejectTarget(request);
  }

  async function handleApprove() {
    if (!approveTarget) return;
    if (!selectedOperatorId) {
      toast.error("Please select an active operator");
      return;
    }

    setSubmittingAction(true);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${approveTarget._id}/approve`, {
        method: "PATCH",
        body: JSON.stringify({ operatorId: selectedOperatorId }),
      });
      toast.success(res.message);
      setApproveTarget(null);
      await fetchRequests();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve request");
    } finally {
      setSubmittingAction(false);
    }
  }

  async function handleReassign() {
    if (!reassignTarget) return;
    if (!selectedOperatorId) {
      toast.error("Please select a new active operator");
      return;
    }

    setSubmittingAction(true);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${reassignTarget._id}/reassign`, {
        method: "PATCH",
        body: JSON.stringify({ operatorId: selectedOperatorId }),
      });
      toast.success(res.message);
      setReassignTarget(null);
      await fetchRequests();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reassign operator");
    } finally {
      setSubmittingAction(false);
    }
  }

  async function handleReject(values: RejectFormValues) {
    if (!rejectTarget) return;
    setSubmittingAction(true);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${rejectTarget._id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason: values.rejectionReason }),
      });
      toast.success(res.message);
      setRejectTarget(null);
      await fetchRequests();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject request");
    } finally {
      setSubmittingAction(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Collection Requests</h1>
        <p className="text-sm text-muted-foreground">
          Review incoming requests, assign or reassign operators, and handle rejections.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Request # or customer name..."
            className="pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as RequestStatus | "");
            setPage(1);
          }}
          aria-label="Filter by request status"
          className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <option value="">All Request Statuses</option>
          {REQUEST_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {formatStatusLabel(status)}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => {
            setPaymentFilter(e.target.value as PaymentStatus | "");
            setPage(1);
          }}
          aria-label="Filter by payment status"
          className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <option value="">All Payment Statuses</option>
          {PAYMENT_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {formatStatusLabel(status)}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as "newest" | "oldest");
            setPage(1);
          }}
          aria-label="Sort requests"
          className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchRequests()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Area</TableHead>
              <TableHead>Operator</TableHead>
              <TableHead>Fee</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-14" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="ml-auto h-8 w-28" /></TableCell>
                </TableRow>
              ))
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                  No collection requests found.
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                const canApprove = request.requestStatus === "REQUESTED";
                const canReassign =
                  request.requestStatus === "APPROVED" ||
                  request.requestStatus === "SCHEDULED";
                const canReject =
                  request.requestStatus === "REQUESTED" ||
                  request.requestStatus === "APPROVED" ||
                  request.requestStatus === "SCHEDULED";
                const fee = request.finalFee ?? request.estimatedFee;

                return (
                  <TableRow key={request._id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {request.requestNumber}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div>
                        <p className="font-medium text-sm">
                          {request.customer?.name ?? "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {request.customer?.email ?? "—"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {getServiceAreaLabel(request.serviceAreaId)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {request.operator?.name ?? (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      ${fee.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={getRequestStatusClassName(request.requestStatus)}
                      >
                        {formatStatusLabel(request.requestStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={getPaymentStatusClassName(request.paymentStatus)}
                      >
                        {formatStatusLabel(request.paymentStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDetailTarget(request)}
                          title="View Details"
                        >
                          <Eye className="size-4" />
                          <span className="sr-only">View details</span>
                        </Button>
                        {canApprove ? (
                          <Button
                            variant="outline"
                            size="xs"
                            className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                            onClick={() => openApprove(request)}
                          >
                            <CheckCircle2 className="size-3.5" />
                            Approve
                          </Button>
                        ) : null}
                        {canReassign ? (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => openReassign(request)}
                          >
                            <RefreshCw className="size-3.5" />
                            Reassign
                          </Button>
                        ) : null}
                        {canReject ? (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => openReject(request)}
                            title="Reject Request"
                          >
                            <XCircle className="size-4" />
                            <span className="sr-only">Reject request</span>
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {total > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-muted-foreground">
          <p>
            Page {page} of {totalPages} ({total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* View Details Dialog */}
      <Dialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          {detailTarget ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{detailTarget.requestNumber}</DialogTitle>
                  <Badge
                    variant="outline"
                    className={getRequestStatusClassName(detailTarget.requestStatus)}
                  >
                    {formatStatusLabel(detailTarget.requestStatus)}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={getPaymentStatusClassName(detailTarget.paymentStatus)}
                  >
                    Payment: {formatStatusLabel(detailTarget.paymentStatus)}
                  </Badge>
                </div>
                <DialogDescription>
                  Submitted on {new Date(detailTarget.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Customer</p>
                    <p className="font-medium">{detailTarget.customer?.name ?? "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">
                      {detailTarget.customer?.email ?? ""}
                      {detailTarget.customer?.phone ? ` · ${detailTarget.customer.phone}` : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Assigned Operator</p>
                    <p className="font-medium">
                      {detailTarget.operator?.name ?? "Unassigned"}
                    </p>
                    {detailTarget.operator ? (
                      <p className="text-xs text-muted-foreground">
                        {detailTarget.operator.email}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Service Area</p>
                    <p className="font-medium">{getServiceAreaLabel(detailTarget.serviceAreaId)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Pickup Address</p>
                    <p className="font-medium">{detailTarget.pickupAddress}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Preferred Date</p>
                    <p className="font-medium">
                      {new Date(detailTarget.preferredDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Time Slot</p>
                    <p className="font-medium">{detailTarget.preferredTimeSlot}</p>
                  </div>
                  {detailTarget.additionalInstructions ? (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">Additional Instructions</p>
                      <p>{detailTarget.additionalInstructions}</p>
                    </div>
                  ) : null}
                  {detailTarget.rejectionReason ? (
                    <div className="sm:col-span-2 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-rose-900">
                      <p className="text-xs font-semibold">Rejection Reason</p>
                      <p className="text-xs mt-0.5">{detailTarget.rejectionReason}</p>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Category</TableHead>
                        <TableHead>Rate</TableHead>
                        <TableHead>Est. Wt.</TableHead>
                        <TableHead>Act. Wt.</TableHead>
                        <TableHead className="text-right">Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detailTarget.items.map((item, idx) => {
                        const weight = item.actualWeightKg ?? item.estimatedWeightKg;
                        return (
                          <TableRow key={`${item.categoryId}-${idx}`}>
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                {item.wasteImage ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={item.wasteImage}
                                    alt={item.categoryName}
                                    className="size-9 rounded border object-cover shrink-0"
                                  />
                                ) : null}
                                <div>
                                  <p className="font-medium">{item.categoryName}</p>
                                  {item.description ? (
                                    <p className="text-xs text-muted-foreground">
                                      {item.description}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>${item.unitPrice.toFixed(2)}/kg</TableCell>
                            <TableCell>{item.estimatedWeightKg} kg</TableCell>
                            <TableCell>
                              {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              ${(weight * item.unitPrice).toFixed(2)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-3 text-sm">
                    <span>
                      Estimated:{" "}
                      <strong>${detailTarget.estimatedFee.toFixed(2)}</strong>
                    </span>
                    <span>
                      Final:{" "}
                      <strong className="text-emerald-800">
                        {detailTarget.finalFee !== null
                          ? `$${detailTarget.finalFee.toFixed(2)}`
                          : "Pending"}
                      </strong>
                    </span>
                  </div>
                </div>

                {detailTarget.items.some(
                  (item) => item.recycling?.processingStatus === "PROCESSED",
                ) ? (
                  <div className="rounded-lg border overflow-hidden">
                    <div className="border-b bg-muted/30 px-4 py-2 text-xs font-semibold">
                      Recycling Summary
                    </div>
                    <div className="divide-y">
                      {detailTarget.items
                        .filter((item) => item.recycling?.processingStatus === "PROCESSED")
                        .map((item) => (
                          <div
                            key={item.categoryId}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium">{item.categoryName}</p>
                              {item.recycling?.processingNotes ? (
                                <p className="text-muted-foreground">
                                  {item.recycling.processingNotes}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800 border border-emerald-200">
                                Recycled: {item.recycling?.recyclableWeightKg ?? 0} kg
                              </span>
                              <span className="rounded bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 border border-zinc-200">
                                Non-Rec.: {item.recycling?.nonRecyclableWeightKg ?? 0} kg
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <DialogFooter showCloseButton />
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Approve & Assign Dialog */}
      <Dialog
        open={approveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setApproveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approve &amp; Assign Operator</DialogTitle>
            <DialogDescription>
              Approve {approveTarget?.requestNumber} and assign an active field operator.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="approve-operator">Select Active Operator</Label>
            <select
              id="approve-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <option value="">Choose an operator...</option>
              {activeOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.email}) — {op.assignedRequestCount} assigned
                </option>
              ))}
            </select>
            {activeOperators.length === 0 ? (
              <p className="text-xs text-destructive">
                No active operators available. Create or activate one under Operators.
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveTarget(null)}
              disabled={submittingAction}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={submittingAction || !selectedOperatorId}
              onClick={() => void handleApprove()}
            >
              {submittingAction ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Approving...
                </>
              ) : (
                "Approve & Assign"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reassign Operator Dialog */}
      <Dialog
        open={reassignTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReassignTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Operator</DialogTitle>
            <DialogDescription>
              Reassign {reassignTarget?.requestNumber} from{" "}
              {reassignTarget?.operator?.name ?? "current operator"} to another active operator.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="reassign-operator">Select New Operator</Label>
            <select
              id="reassign-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <option value="">Choose an operator...</option>
              {reassignableOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.email}) — {op.assignedRequestCount} assigned
                </option>
              ))}
            </select>
            {reassignableOperators.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No other active operators are available for reassignment.
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReassignTarget(null)}
              disabled={submittingAction}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={submittingAction || !selectedOperatorId}
              onClick={() => void handleReassign()}
            >
              {submittingAction ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Reassigning...
                </>
              ) : (
                "Confirm Reassign"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Request Dialog */}
      <Dialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting {rejectTarget?.requestNumber}. The customer will
              be notified.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={rejectForm.handleSubmit(handleReject)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="rejection-reason">Rejection Reason</Label>
              <Textarea
                id="rejection-reason"
                rows={4}
                placeholder="Explain why this pickup request cannot be fulfilled"
                {...rejectForm.register("rejectionReason")}
              />
              {rejectForm.formState.errors.rejectionReason ? (
                <p className="text-xs text-destructive">
                  {rejectForm.formState.errors.rejectionReason.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
                disabled={submittingAction}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={submittingAction}>
                {submittingAction ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Rejecting...
                  </>
                ) : (
                  "Confirm Rejection"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
