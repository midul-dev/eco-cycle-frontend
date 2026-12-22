"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-red-700">
          <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden="true" />
          500 Error
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mx-auto mt-2 max-w-[38ch] break-words text-sm text-muted-foreground">
          {error.message || "An unexpected error occurred while loading this page"}
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">
            Digest: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex flex-col justify-center gap-2.5 border-t border-slate-100 pt-6 sm:flex-row">
          <Button
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => reset()}
          >
            <RotateCcw className="size-4" strokeWidth={1.75} />
            Try again
          </Button>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Back to home
          </Button>
        </div>
      </div>
    </main>
  );
}
