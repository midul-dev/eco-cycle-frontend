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
  serviceArea?: {
    _id: string;
    name: string;
    city: string;
  } | null;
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
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Collection requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review incoming requests, assign or reassign operators, and handle rejections
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search request # or customer"
            className="h-10 rounded-lg border-border bg-card pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as RequestStatus | "");
            setPage(1);
          }}
          aria-label="Filter by request status"
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">All request statuses</option>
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
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">All payment statuses</option>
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
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
            onClick={() => void fetchRequests()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">All requests</h2>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {total} {total === 1 ? "request" : "requests"}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="min-w-[920px]">
            <TableHeader className="bg-muted/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Request #
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Customer
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Area
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Operator
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                  Fee
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Payment
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index} className="border-slate-100">
                    <TableCell className="px-5 py-3.5"><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell className="px-4 py-3.5">
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-36" />
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3.5"><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell className="px-4 py-3.5"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="px-4 py-3.5 text-right"><Skeleton className="ml-auto h-4 w-14" /></TableCell>
                    <TableCell className="px-4 py-3.5"><Skeleton className="h-6 w-24 rounded-md" /></TableCell>
                    <TableCell className="px-4 py-3.5"><Skeleton className="h-6 w-16 rounded-md" /></TableCell>
                    <TableCell className="px-5 py-3.5 text-right"><Skeleton className="ml-auto h-8 w-28 rounded-lg" /></TableCell>
                  </TableRow>
                ))
              ) : requests.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-foreground">No collection requests found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Try adjusting your search or status filters
                    </p>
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
                    <TableRow
                      key={request._id}
                      className="border-slate-100 transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-medium tabular-nums text-foreground">
                        {request.requestNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3.5">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {request.customer?.name ?? "Unknown"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.customer?.email ?? "—"}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3.5 text-sm text-muted-foreground">
                        {getServiceAreaLabel(request.serviceAreaId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3.5 text-sm text-foreground">
                        {request.operator?.name ?? (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3.5 text-right text-sm font-medium tabular-nums text-foreground">
                        ${fee.toFixed(2)}
                      </TableCell>
                      <TableCell className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={`rounded-md ${getRequestStatusClassName(request.requestStatus)}`}
                        >
                          {formatStatusLabel(request.requestStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3.5">
                        <Badge
                          variant="outline"
                          className={`rounded-md ${getPaymentStatusClassName(request.paymentStatus)}`}
                        >
                          {formatStatusLabel(request.paymentStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => setDetailTarget(request)}
                            title="View details"
                          >
                            <Eye className="size-4" strokeWidth={1.75} />
                            <span className="sr-only">View details</span>
                          </Button>
                          {canApprove ? (
                            <Button
                              variant="outline"
                              className="h-10 rounded-lg border-emerald-200 bg-card px-3 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 sm:h-9"
                              onClick={() => openApprove(request)}
                            >
                              <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                              Approve
                            </Button>
                          ) : null}
                          {canReassign ? (
                            <Button
                              variant="outline"
                              className="h-10 rounded-lg border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted sm:h-9"
                              onClick={() => openReassign(request)}
                            >
                              <RefreshCw className="size-3.5" strokeWidth={1.75} />
                              Reassign
                            </Button>
                          ) : null}
                          {canReject ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => openReject(request)}
                              title="Reject request"
                            >
                              <XCircle className="size-4" strokeWidth={1.75} />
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
      </div>

      {/* Pagination */}
      {total > 0 ? (
        <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-nums">
            Page {page} of {totalPages} · {total} {total === 1 ? "request" : "requests"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} />
              Previous
            </Button>
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
              <ChevronRight className="size-4" strokeWidth={1.75} />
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
        <DialogContent className="max-h-[85vh] overflow-y-auto rounded-xl border border-border bg-card shadow-sm sm:max-w-2xl">
          {detailTarget ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="font-mono text-lg font-semibold tabular-nums tracking-tight text-foreground">
                    {detailTarget.requestNumber}
                  </DialogTitle>
                  <Badge
                    variant="outline"
                    className={`rounded-md ${getRequestStatusClassName(detailTarget.requestStatus)}`}
                  >
                    {formatStatusLabel(detailTarget.requestStatus)}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`rounded-md ${getPaymentStatusClassName(detailTarget.paymentStatus)}`}
                  >
                    Payment: {formatStatusLabel(detailTarget.paymentStatus)}
                  </Badge>
                </div>
                <DialogDescription className="text-sm text-muted-foreground">
                  Submitted on {new Date(detailTarget.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 text-sm">
                <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Customer</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {detailTarget.customer?.name ?? "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {detailTarget.customer?.email ?? ""}
                      {detailTarget.customer?.phone ? ` · ${detailTarget.customer.phone}` : ""}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Assigned operator</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {detailTarget.operator?.name ?? "Unassigned"}
                    </p>
                    {detailTarget.operator ? (
                      <p className="text-xs text-muted-foreground">
                        {detailTarget.operator.email}
                      </p>
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Service area</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {getServiceAreaLabel(detailTarget.serviceAreaId)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Pickup address</p>
                    <p className="mt-0.5 font-medium text-foreground">{detailTarget.pickupAddress}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Preferred date</p>
                    <p className="mt-0.5 font-medium tabular-nums text-foreground">
                      {new Date(detailTarget.preferredDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Time slot</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {detailTarget.preferredTimeSlot}
                    </p>
                  </div>
                  {detailTarget.additionalInstructions ? (
                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium text-muted-foreground">
                        Additional instructions
                      </p>
                      <p className="mt-0.5 text-foreground">{detailTarget.additionalInstructions}</p>
                    </div>
                  ) : null}
                  {detailTarget.rejectionReason ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 sm:col-span-2">
                      <p className="text-xs font-semibold">Rejection reason</p>
                      <p className="mt-0.5 text-xs">{detailTarget.rejectionReason}</p>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Waste items
                  </h3>
                  <div className="overflow-x-auto">
                    <Table className="min-w-[520px]">
                      <TableHeader className="bg-muted/50">
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead className="py-2.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                            Category
                          </TableHead>
                          <TableHead className="py-2.5 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                            Rate
                          </TableHead>
                          <TableHead className="py-2.5 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                            Est. wt
                          </TableHead>
                          <TableHead className="py-2.5 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                            Act. wt
                          </TableHead>
                          <TableHead className="py-2.5 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                            Subtotal
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailTarget.items.map((item, idx) => {
                          const weight = item.actualWeightKg ?? item.estimatedWeightKg;
                          return (
                            <TableRow key={`${item.categoryId}-${idx}`} className="border-slate-100">
                              <TableCell className="py-3">
                                <div className="flex items-center gap-2.5">
                                  {item.wasteImage ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img
                                      src={item.wasteImage}
                                      alt={item.categoryName}
                                      className="size-9 shrink-0 rounded-md border border-border object-cover"
                                    />
                                  ) : null}
                                  <div className="min-w-0">
                                    <p className="font-medium text-foreground">{item.categoryName}</p>
                                    {item.description ? (
                                      <p className="text-xs text-muted-foreground">
                                        {item.description}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="whitespace-nowrap py-3 text-right tabular-nums text-muted-foreground">
                                ${item.unitPrice.toFixed(2)}/kg
                              </TableCell>
                              <TableCell className="whitespace-nowrap py-3 text-right tabular-nums text-muted-foreground">
                                {item.estimatedWeightKg} kg
                              </TableCell>
                              <TableCell className="whitespace-nowrap py-3 text-right tabular-nums text-foreground">
                                {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                              </TableCell>
                              <TableCell className="whitespace-nowrap py-3 text-right font-medium tabular-nums text-foreground">
                                ${(weight * item.unitPrice).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
                    <span className="text-muted-foreground">
                      Estimated:{" "}
                      <span className="font-semibold tabular-nums text-foreground">
                        ${detailTarget.estimatedFee.toFixed(2)}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      Final:{" "}
                      <span className="font-semibold tabular-nums text-primary">
                        {detailTarget.finalFee !== null
                          ? `$${detailTarget.finalFee.toFixed(2)}`
                          : "Pending"}
                      </span>
                    </span>
                  </div>
                </div>

                {detailTarget.items.some(
                  (item) => item.recycling?.processingStatus === "PROCESSED",
                ) ? (
                  <div className="border-t border-slate-100 pt-4">
                    <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                      Recycling summary
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {detailTarget.items
                        .filter((item) => item.recycling?.processingStatus === "PROCESSED")
                        .map((item) => (
                          <div
                            key={item.categoryId}
                            className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-foreground">{item.categoryName}</p>
                              {item.recycling?.processingNotes ? (
                                <p className="text-muted-foreground">
                                  {item.recycling.processingNotes}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium tabular-nums text-emerald-800">
                                Recycled: {item.recycling?.recyclableWeightKg ?? 0} kg
                              </span>
                              <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-medium tabular-nums text-slate-700">
                                Non-rec.: {item.recycling?.nonRecyclableWeightKg ?? 0} kg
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
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Approve and assign operator
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Approve {approveTarget?.requestNumber} and assign an active field operator
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="approve-operator" className="text-sm font-medium text-foreground">
              Active operator <span className="text-destructive">*</span>
            </Label>
            <select
              id="approve-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select an operator</option>
              {activeOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name}
                  {op.serviceArea ? ` — ${op.serviceArea.name}` : ""} ({op.assignedRequestCount}{" "}
                  assigned)
                </option>
              ))}
            </select>
            {activeOperators.length === 0 ? (
              <p className="text-xs text-destructive">
                No active operators available. Create or activate one under Operators.
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              onClick={() => setApproveTarget(null)}
              disabled={submittingAction}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={submittingAction || !selectedOperatorId}
              onClick={() => void handleApprove()}
            >
              {submittingAction ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Approving...
                </>
              ) : (
                "Approve and assign"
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
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Reassign operator
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Reassign {reassignTarget?.requestNumber} from{" "}
              {reassignTarget?.operator?.name ?? "current operator"} to another active operator
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="reassign-operator" className="text-sm font-medium text-foreground">
              New operator <span className="text-destructive">*</span>
            </Label>
            <select
              id="reassign-operator"
              value={selectedOperatorId}
              onChange={(e) => setSelectedOperatorId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select an operator</option>
              {reassignableOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name}
                  {op.serviceArea ? ` — ${op.serviceArea.name}` : ""} ({op.assignedRequestCount}{" "}
                  assigned)
                </option>
              ))}
            </select>
            {reassignableOperators.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No other active operators are available for reassignment
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              onClick={() => setReassignTarget(null)}
              disabled={submittingAction}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={submittingAction || !selectedOperatorId}
              onClick={() => void handleReassign()}
            >
              {submittingAction ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Reassigning...
                </>
              ) : (
                "Confirm reassign"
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
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Reject request
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Provide a clear reason for rejecting {rejectTarget?.requestNumber}. The customer will
              be notified.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={rejectForm.handleSubmit(handleReject)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="rejection-reason" className="text-sm font-medium text-foreground">
                Rejection reason <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="rejection-reason"
                rows={4}
                placeholder="Explain why this pickup request cannot be fulfilled"
                className="rounded-lg border-border bg-card"
                aria-invalid={Boolean(rejectForm.formState.errors.rejectionReason)}
                {...rejectForm.register("rejectionReason")}
              />
              {rejectForm.formState.errors.rejectionReason ? (
                <p className="text-xs text-destructive">
                  {rejectForm.formState.errors.rejectionReason.message}
                </p>
              ) : null}
            </div>

            <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                onClick={() => setRejectTarget(null)}
                disabled={submittingAction}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                className="h-10 rounded-lg bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-red-800"
                disabled={submittingAction}
              >
                {submittingAction ? (
                  <>
                    <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                    Rejecting...
                  </>
                ) : (
                  "Confirm rejection"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
