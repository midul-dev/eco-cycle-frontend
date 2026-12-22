"use client";

import { ChevronLeft, ChevronRight, ClipboardList, Eye, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  formatStatusLabel,
  getPaymentStatusClassName,
  getRequestStatusClassName,
  getServiceAreaLabel,
  REQUEST_STATUS_OPTIONS,
  type CollectionRequest,
  type RequestStatus,
} from "@/lib/request-types";

const PAGE_LIMIT = 10;

export default function OperatorRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "">("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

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
      params.set("sort", "newest");
      params.set("page", String(page));
      params.set("limit", String(PAGE_LIMIT));

      const res = await apiFetch<CollectionRequest[]>(`/requests?${params.toString()}`);
      setRequests(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assigned requests");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRequests();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRequests]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const hasFilters = Boolean(debouncedSearch || statusFilter);

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Assigned requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Confirm pickup schedules and record collected weights for your assigned jobs.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
        <div className="relative min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search request number"
            aria-label="Search by request number"
            className="h-10 rounded-lg border-input bg-card pl-9 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as RequestStatus | "");
            setPage(1);
          }}
          aria-label="Filter by request status"
          className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          <option value="">All statuses</option>
          {REQUEST_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {formatStatusLabel(status)}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchRequests()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <Table className="min-w-[780px]">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/50 hover:bg-muted/50">
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Request
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Customer
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Area
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Pickup date
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Fee
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Payment
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index} className="border-border">
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="ml-auto h-4 w-14" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-5 w-24 rounded-md" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-5 w-16 rounded-md" />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <Skeleton className="ml-auto h-9 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                      <ClipboardList
                        className="size-5 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                      <p className="text-sm font-medium text-foreground">
                        {hasFilters
                          ? "No requests match your filters"
                          : "No assigned requests yet"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {hasFilters
                          ? "Try adjusting your search or clearing the status filter."
                          : "Approved requests assigned by an admin will appear here."}
                      </p>
                      {hasFilters ? (
                        <Button
                          variant="outline"
                          className="mt-2 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
                          onClick={() => {
                            setSearchInput("");
                            setDebouncedSearch("");
                            setStatusFilter("");
                            setPage(1);
                          }}
                        >
                          Clear filters
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => {
                  const displayDate = request.scheduledDate ?? request.preferredDate;
                  const fee = request.finalFee ?? request.estimatedFee;

                  return (
                    <TableRow
                      key={request._id}
                      className="border-border transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="whitespace-nowrap px-4 py-3 font-mono text-sm font-medium tabular-nums text-foreground">
                        {request.requestNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {request.customer?.name ?? "Customer"}
                          </p>
                          {request.customer?.phone ? (
                            <p className="text-xs tabular-nums text-muted-foreground">
                              {request.customer.phone}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                        {getServiceAreaLabel(request.serviceAreaId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-sm">
                        <p className="tabular-nums text-foreground">
                          {new Date(displayDate).toLocaleDateString()}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          {request.scheduledTimeSlot || request.preferredTimeSlot}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-right text-sm tabular-nums">
                        <span className="font-medium text-foreground">${fee.toFixed(2)}</span>
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          {request.finalFee !== null ? "final" : "est."}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`rounded-md ${getRequestStatusClassName(request.requestStatus)}`}
                        >
                          {formatStatusLabel(request.requestStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`rounded-md ${getPaymentStatusClassName(request.paymentStatus)}`}
                        >
                          {formatStatusLabel(request.paymentStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          className="h-10 rounded-lg border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-9"
                          nativeButton={false}
                          render={<Link href={`/operator/requests/${request._id}`} />}
                        >
                          <Eye className="size-4 text-muted-foreground" strokeWidth={1.75} />
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {total > 0 ? (
        <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-nums">
            Page {page} of {totalPages} · {total} {total === 1 ? "request" : "requests"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} />
              Previous
            </Button>
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
