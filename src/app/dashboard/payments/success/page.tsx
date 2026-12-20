"use client";

import { ArrowRight, CheckCircle2, Loader2, XCircle } from "lucide-react";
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
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-10 text-center space-y-4">
        <Loader2 className="mx-auto size-10 animate-spin text-emerald-700" />
        <h1 className="text-xl font-semibold">Verifying your payment...</h1>
        <p className="text-sm text-muted-foreground">
          Confirming transaction status directly with Stripe.
        </p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center space-y-4">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-700">
          <XCircle className="size-8" />
        </div>
        <h1 className="text-xl font-semibold">Payment Verification Failed</h1>
        <p className="text-sm text-muted-foreground">
          {error ?? "Unable to confirm this payment session."}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center pt-2">
          {sessionId ? (
            <Button variant="outline" onClick={() => void verify()}>
              Try Again
            </Button>
          ) : null}
          <Button
            className="bg-emerald-700 text-white hover:bg-emerald-800"
            nativeButton={false}
            render={<Link href="/dashboard/requests" />}
          >
            Back to My Requests
          </Button>
        </div>
      </div>
    );
  }

  const { payment } = result;
  const isPaid = payment.status === "PAID";

  return (
    <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 space-y-6">
      <div className="text-center space-y-2">
        <div
          className={`mx-auto flex size-14 items-center justify-center rounded-full ${
            isPaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          <CheckCircle2 className="size-8" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isPaid ? "Payment Confirmed" : "Payment Status Updated"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isPaid
            ? "Your verified collection payment has been recorded."
            : "Your payment is not yet marked as paid. Check details below."}
        </p>
      </div>

      <div className="rounded-xl border bg-muted/20 p-5 text-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Request Number</span>
          <span className="font-semibold">{payment.requestNumber}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Amount Paid</span>
          <span className="font-semibold text-emerald-800">
            ${payment.amount.toFixed(2)} {payment.currency.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Status</span>
          <Badge variant="outline" className={getPaymentStatusClassName(payment.status)}>
            {formatStatusLabel(payment.status)}
          </Badge>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Method</span>
          <span className="capitalize">{payment.paymentMethod}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Transaction ID</span>
          <span className="font-mono text-xs truncate max-w-[220px]">
            {payment.stripePaymentIntentId ?? payment.stripeSessionId}
          </span>
        </div>
        {payment.paidAt ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Paid At</span>
            <span>{new Date(payment.paidAt).toLocaleString()}</span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Button
          className="bg-emerald-700 text-white hover:bg-emerald-800"
          nativeButton={false}
          render={<Link href={`/dashboard/requests/${payment.requestId}`} />}
        >
          View Request Details
          <ArrowRight className="size-4" />
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/dashboard/payments" />}
        >
          Payment History
        </Button>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg rounded-2xl border bg-card p-10 text-center">
          <Loader2 className="mx-auto size-8 animate-spin text-emerald-700" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
