"use client";

import { ChevronLeft, ChevronRight, CreditCard, Eye } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
  type PaymentStatus,
} from "@/lib/request-types";

interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: Exclude<PaymentStatus, "UNPAID">;
  paidAt: string | null;
  createdAt: string;
}

const PAGE_LIMIT = 10;

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<PaymentRecord | null>(null);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaymentRecord[]>(
        `/payments/my?page=${page}&limit=${PAGE_LIMIT}`,
        { cache: "no-store" },
      );
      setPayments(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payment history");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPayments();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchPayments]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Payment history
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review all your verified Stripe transactions and payment attempts.
        </p>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchPayments()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/50 hover:bg-muted/50">
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Request
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Transaction ID
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Amount
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Method
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Date
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium text-muted-foreground">
                  Status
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
                      <Skeleton className="h-4 w-36" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="ml-auto h-4 w-16" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Skeleton className="h-5 w-16 rounded-md" />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <Skeleton className="ml-auto h-9 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                      <CreditCard
                        className="size-5 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                      <p className="text-sm font-medium text-foreground">
                        No payment transactions yet
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Completed and attempted payments for collected pickups appear here.
                      </p>
                      <Button
                        variant="outline"
                        className="mt-2 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
                        nativeButton={false}
                        render={<Link href="/dashboard/requests" />}
                      >
                        View my requests
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((payment) => {
                  const txId = payment.stripePaymentIntentId ?? payment.stripeSessionId;
                  return (
                    <TableRow
                      key={payment._id}
                      className="border-border transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="whitespace-nowrap px-4 py-3 font-mono text-sm font-medium tabular-nums">
                        <Link
                          href={`/dashboard/requests/${payment.requestId}`}
                          className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {payment.requestNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate px-4 py-3 font-mono text-xs text-muted-foreground">
                        {txId}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium tabular-nums text-foreground">
                        ${payment.amount.toFixed(2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-sm capitalize text-muted-foreground">
                        {payment.paymentMethod}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-foreground">
                        {new Date(payment.paidAt ?? payment.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`rounded-md ${getPaymentStatusClassName(payment.status)}`}
                        >
                          {formatStatusLabel(payment.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          className="h-10 rounded-lg border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-9"
                          onClick={() => setSelected(payment)}
                        >
                          <Eye className="size-4 text-muted-foreground" strokeWidth={1.75} />
                          Details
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
            Page {page} of {totalPages} · {total}{" "}
            {total === 1 ? "transaction" : "transactions"}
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

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="sm:max-w-md border border-border shadow-sm">
          {selected ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                    Transaction details
                  </DialogTitle>
                  <Badge
                    variant="outline"
                    className={`rounded-md ${getPaymentStatusClassName(selected.status)}`}
                  >
                    {formatStatusLabel(selected.status)}
                  </Badge>
                </div>
                <DialogDescription className="font-mono text-xs tabular-nums">
                  Request {selected.requestNumber}
                </DialogDescription>
              </DialogHeader>

              <dl className="divide-y divide-border border-y border-border text-sm">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-semibold tabular-nums text-foreground">
                    ${selected.amount.toFixed(2)} {selected.currency.toUpperCase()}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Method</dt>
                  <dd className="capitalize text-foreground">{selected.paymentMethod}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="tabular-nums text-foreground">
                    {new Date(selected.createdAt).toLocaleString()}
                  </dd>
                </div>
                {selected.paidAt ? (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-muted-foreground">Paid at</dt>
                    <dd className="tabular-nums text-foreground">
                      {new Date(selected.paidAt).toLocaleString()}
                    </dd>
                  </div>
                ) : null}
                <div className="space-y-1 py-2.5">
                  <dt className="text-xs text-muted-foreground">Stripe session ID</dt>
                  <dd className="break-all font-mono text-xs text-foreground">
                    {selected.stripeSessionId}
                  </dd>
                </div>
                {selected.stripePaymentIntentId ? (
                  <div className="space-y-1 py-2.5">
                    <dt className="text-xs text-muted-foreground">Payment intent ID</dt>
                    <dd className="break-all font-mono text-xs text-foreground">
                      {selected.stripePaymentIntentId}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/dashboard/requests/${selected.requestId}`}
                      onClick={() => setSelected(null)}
                    />
                  }
                >
                  Open request
                </Button>
                <Button
                  className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  onClick={() => setSelected(null)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
