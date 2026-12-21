"use client";

import { ArrowRight, Layers, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CategoryDetailsDialog } from "@/components/shared/category-details-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import {
  useActiveCategories,
  type PublicWasteCategory,
} from "@/lib/use-active-categories";

function WasteCategoriesContent() {
  const searchParams = useSearchParams();
  const linkedCategoryId = searchParams.get("category");
  const { data: session } = useSession();
  const { categories, loading, error, refetch } = useActiveCategories();
  const [query, setQuery] = useState("");
  const [manualSelection, setManualSelection] = useState<PublicWasteCategory | null>(null);
  const [dismissedLinkId, setDismissedLinkId] = useState<string | null>(null);

  const pickupHref =
    session?.user?.role === "CUSTOMER"
      ? "/dashboard/request-pickup"
      : "/login?callbackUrl=%2Fdashboard%2Frequest-pickup";

  const linkedCategory = useMemo(() => {
    if (!linkedCategoryId || dismissedLinkId === linkedCategoryId) return null;
    return categories.find((cat) => cat._id === linkedCategoryId) ?? null;
  }, [categories, linkedCategoryId, dismissedLinkId]);

  const activeDialogCategory = manualSelection ?? linkedCategory;

  const filteredCategories = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return categories;
    return categories.filter((cat) => {
      const inName = cat.name.toLowerCase().includes(normalized);
      const inDesc = cat.description.toLowerCase().includes(normalized);
      const inExamples = cat.examples.some((ex) => ex.toLowerCase().includes(normalized));
      return inName || inDesc || inExamples;
    });
  }, [categories, query]);

  const hasQuery = query.trim().length > 0;

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-4">
              <p className="text-sm font-medium text-muted-foreground">Waste categories</p>
              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-foreground lg:text-5xl">
                What we collect and how it is priced
              </h1>
              <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground">
                Browse accepted materials, view live per-kg collection rates, and check item
                examples before scheduling a pickup.
              </p>
            </div>

            <div className="relative w-full shrink-0 lg:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search categories"
                aria-label="Search waste categories"
                className="h-10 rounded-lg border-border bg-background pl-9 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        {!loading && !error && categories.length > 0 ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm tabular-nums text-muted-foreground">
              {hasQuery
                ? `Showing ${filteredCategories.length} of ${categories.length} categories`
                : `${categories.length} active ${categories.length === 1 ? "category" : "categories"}`}
            </p>
            {hasQuery ? (
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                onClick={() => setQuery("")}
              >
                Clear search
              </Button>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <div className="space-y-3 rounded-xl border border-destructive/20 bg-card p-6 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <div className="mt-2 border-t border-border pt-4">
                    <div className="flex gap-1.5">
                      <Skeleton className="h-6 w-16 rounded-md" />
                      <Skeleton className="h-6 w-20 rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="mt-auto h-10 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="space-y-2 rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Layers className="mx-auto size-5 text-muted-foreground" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-foreground">
              {categories.length === 0
                ? "No active categories yet"
                : "No categories match your search"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {categories.length === 0
                ? "Active waste categories configured by the admin will appear here automatically."
                : "Try searching for another material or clear your search filter."}
            </p>
            {hasQuery ? (
              <Button
                variant="outline"
                className="mt-2 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
                onClick={() => setQuery("")}
              >
                Clear search
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((category) => (
              <article
                key={category._id}
                className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-slate-300"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex min-w-0 items-start justify-between gap-4">
                    <h2 className="min-w-0 text-lg font-semibold leading-snug tracking-tight text-foreground">
                      {category.name}
                    </h2>
                    <div className="shrink-0 text-right leading-none">
                      <p className="text-lg font-semibold tracking-tight tabular-nums text-foreground">
                        ${category.pricePerKg.toFixed(2)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">per kg</p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>

                  <div className="mt-5 border-t border-border pt-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-muted-foreground">Accepted items</p>
                      {category.examples.length > 0 ? (
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          {category.examples.length}
                        </span>
                      ) : null}
                    </div>

                    {category.examples.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {category.examples.slice(0, 3).map((example) => (
                          <span
                            key={example}
                            className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs text-foreground"
                          >
                            {example}
                          </span>
                        ))}
                        {category.examples.length > 3 ? (
                          <span className="rounded-md border border-border bg-card px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                            +{category.examples.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Open details for guidance</p>
                    )}
                  </div>

                  <div className="mt-auto grid grid-cols-1 gap-2.5 pt-6 sm:grid-cols-[auto_minmax(0,1fr)]">
                    <Button
                      variant="outline"
                      className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      onClick={() => setManualSelection(category)}
                    >
                      Details
                    </Button>
                    <Button
                      className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      nativeButton={false}
                      render={<Link href={pickupHref} />}
                    >
                      Request pickup
                      <ArrowRight className="size-4" strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <CategoryDetailsDialog
        category={activeDialogCategory}
        pickupHref={pickupHref}
        onClose={() => {
          setManualSelection(null);
          if (linkedCategoryId) setDismissedLinkId(linkedCategoryId);
        }}
      />
    </div>
  );
}

export default function WasteCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-96 w-full rounded-xl" />
            ))}
          </div>
        </div>
      }
    >
      <WasteCategoriesContent />
    </Suspense>
  );
}
