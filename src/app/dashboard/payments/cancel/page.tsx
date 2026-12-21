"use client";

import { ArrowLeft, CreditCard, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId");

  const retryHref = requestId ? `/dashboard/requests/${requestId}` : "/dashboard/requests";

  return (
    <div className="mx-auto max-w-lg space-y-6 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-800">
        <XCircle className="size-6" strokeWidth={1.75} />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Payment cancelled
        </h1>
        <p className="mx-auto max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
          No charge was made. Your request remains awaiting payment so you can try again anytime.
        </p>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Button
          className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          nativeButton={false}
          render={<Link href={retryHref} />}
        >
          <CreditCard className="size-4" strokeWidth={1.75} />
          Retry payment
        </Button>
        <Button
          variant="outline"
          className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          nativeButton={false}
          render={<Link href="/dashboard/requests" />}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          My requests
        </Button>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg space-y-5 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <Skeleton className="mx-auto size-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="mx-auto h-7 w-48" />
            <Skeleton className="mx-auto h-4 w-64" />
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
            <Skeleton className="h-10 w-full rounded-lg sm:w-32" />
          </div>
        </div>
      }
    >
      <PaymentCancelContent />
    </Suspense>
  );
}
