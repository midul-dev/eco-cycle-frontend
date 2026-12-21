"use client";

import { ArrowRight, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { formatStatusLabel, getPaymentStatusClassName, type PaymentStatus } from "@/lib/request-types";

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

interface VerifyResponse {
  payment: PaymentRecord;
  stripePaymentStatus: string;
  stripeSessionStatus: string;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(sessionId));
  const [error, setError] = useState<string | null>(
    sessionId ? null : "Missing Stripe session ID.",
  );

  const verify = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<VerifyResponse>(
        `/payments/verify/${encodeURIComponent(sessionId)}`,
        { cache: "no-store" },
      );
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify payment");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void verify();
    }, 0);
    return () => clearTimeout(timer);
  }, [verify]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-border bg-card p-8 text-center sm:p-10">
        <Loader2 className="mx-auto size-6 animate-spin text-primary" strokeWidth={1.75} />
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Verifying your payment
        </h1>
        <p className="text-sm text-muted-foreground">
          Confirming transaction status directly with Stripe.
        </p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-lg space-y-5 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700">
          <XCircle className="size-6" strokeWidth={1.75} />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Payment verification failed
          </h1>
          <p className="text-sm text-muted-foreground">
            {error ?? "Unable to confirm this payment session."}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {sessionId ? (
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              onClick={() => void verify()}
            >
              Try again
            </Button>
          ) : null}
          <Button
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/dashboard/requests" />}
          >
            Back to my requests
          </Button>
        </div>
      </div>
    );
  }

  const { payment } = result;
  const isPaid = payment.status === "PAID";

  return (
    <div className="mx-auto max-w-xl space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
      <div className="space-y-2 text-center">
        <div
          className={`mx-auto flex size-12 items-center justify-center rounded-full border ${
            isPaid
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {isPaid ? (
            <CheckCircle2 className="size-6" strokeWidth={1.75} />
          ) : (
            <Clock className="size-6" strokeWidth={1.75} />
          )}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {isPaid ? "Payment confirmed" : "Payment status updated"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isPaid
            ? "Your verified collection payment has been recorded."
            : "Your payment is not yet marked as paid. Check details below."}
        </p>
      </div>

      <dl className="divide-y divide-border border-y border-border text-sm">
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-muted-foreground">Request number</dt>
          <dd className="font-mono font-semibold tabular-nums text-foreground">
            {payment.requestNumber}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-muted-foreground">Amount paid</dt>
          <dd className="font-semibold tabular-nums text-foreground">
            ${payment.amount.toFixed(2)} {payment.currency.toUpperCase()}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <Badge
              variant="outline"
              className={`rounded-md ${getPaymentStatusClassName(payment.status)}`}
            >
              {formatStatusLabel(payment.status)}
            </Badge>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-muted-foreground">Method</dt>
          <dd className="capitalize text-foreground">{payment.paymentMethod}</dd>
        </div>
        <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <dt className="shrink-0 text-muted-foreground">Transaction ID</dt>
          <dd className="min-w-0 break-all font-mono text-xs text-foreground sm:text-right">
            {payment.stripePaymentIntentId ?? payment.stripeSessionId}
          </dd>
        </div>
        {payment.paidAt ? (
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-muted-foreground">Paid at</dt>
            <dd className="tabular-nums text-foreground">
              {new Date(payment.paidAt).toLocaleString()}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Button
          className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          nativeButton={false}
          render={<Link href={`/dashboard/requests/${payment.requestId}`} />}
        >
          View request details
          <ArrowRight className="size-4" strokeWidth={1.75} />
        </Button>
        <Button
          variant="outline"
          className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          nativeButton={false}
          render={<Link href="/dashboard/payments" />}
        >
          Payment history
        </Button>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg rounded-xl border border-border bg-card p-10 text-center">
          <Loader2 className="mx-auto size-6 animate-spin text-primary" strokeWidth={1.75} />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
