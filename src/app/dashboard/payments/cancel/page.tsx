"use client";

import { ArrowLeft, CreditCard, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId");

  const retryHref = requestId ? `/dashboard/requests/${requestId}` : "/dashboard/requests";

  return (
    <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center space-y-5">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <XCircle className="size-8" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Payment Cancelled</h1>
        <p className="text-sm text-muted-foreground">
          No charge was made. Your request remains awaiting payment so you can try again anytime.
        </p>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center pt-2">
        <Button
          className="bg-emerald-700 text-white hover:bg-emerald-800"
          nativeButton={false}
          render={<Link href={retryHref} />}
        >
          <CreditCard className="size-4" />
          Retry Payment
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/dashboard/requests" />}
        >
          <ArrowLeft className="size-4" />
          My Requests
        </Button>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <PaymentCancelContent />
    </Suspense>
  );
}
