import { ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-slate-700">
          <FileQuestion className="size-4" strokeWidth={1.75} aria-hidden="true" />
          404 Not found
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Page not found
        </h1>
        <p className="mx-auto mt-2 max-w-[36ch] text-sm text-muted-foreground">
          The page you are looking for does not exist or may have been moved
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 border-t border-slate-100 pt-6 sm:flex-row">
          <Button
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/" />}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back to home
          </Button>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/services" />}
          >
            View services
          </Button>
        </div>
      </div>
    </main>
  );
}
