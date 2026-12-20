"use client";

import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Payment History</h1>
        <p className="text-sm text-muted-foreground">
          Review all your verified Stripe transactions and payment attempts.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchPayments()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request #</TableHead>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="ml-auto h-8 w-20" /></TableCell>
                </TableRow>
              ))
            ) : payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No payment transactions found yet.
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => {
                const txId = payment.stripePaymentIntentId ?? payment.stripeSessionId;
                return (
                  <TableRow key={payment._id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      <Link
                        href={`/dashboard/requests/${payment.requestId}`}
                        className="text-emerald-800 hover:underline"
                      >
                        {payment.requestNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground max-w-[180px] truncate">
                      {txId}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      ${payment.amount.toFixed(2)}
                    </TableCell>
                    <TableCell className="capitalize whitespace-nowrap">
                      {payment.paymentMethod}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {new Date(payment.paidAt ?? payment.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={getPaymentStatusClassName(payment.status)}
                      >
                        {formatStatusLabel(payment.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelected(payment)}>
                        <Eye className="size-3.5" />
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

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          {selected ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 pr-6">
                  <DialogTitle>Transaction Details</DialogTitle>
                  <Badge
                    variant="outline"
                    className={getPaymentStatusClassName(selected.status)}
                  >
                    {formatStatusLabel(selected.status)}
                  </Badge>
                </div>
                <DialogDescription>Request {selected.requestNumber}</DialogDescription>
              </DialogHeader>

              <div className="space-y-2.5 text-sm rounded-lg border bg-muted/20 p-4">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-semibold">
                    ${selected.amount.toFixed(2)} {selected.currency.toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Method</span>
                  <span className="capitalize">{selected.paymentMethod}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Created</span>
                  <span>{new Date(selected.createdAt).toLocaleString()}</span>
                </div>
                {selected.paidAt ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Paid At</span>
                    <span>{new Date(selected.paidAt).toLocaleString()}</span>
                  </div>
                ) : null}
                <div className="border-t pt-2.5 space-y-1">
                  <p className="text-xs text-muted-foreground">Stripe Session ID</p>
                  <p className="font-mono text-xs break-all">{selected.stripeSessionId}</p>
                </div>
                {selected.stripePaymentIntentId ? (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Payment Intent ID</p>
                    <p className="font-mono text-xs break-all">{selected.stripePaymentIntentId}</p>
                  </div>
                ) : null}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/dashboard/requests/${selected.requestId}`}
                      onClick={() => setSelected(null)}
                    />
                  }
                >
                  Open Request
                </Button>
                <Button onClick={() => setSelected(null)}>Close</Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
