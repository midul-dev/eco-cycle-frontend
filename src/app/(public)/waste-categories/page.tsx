"use client";

import { motion } from "framer-motion";
import { ArrowRight, Layers, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CategoryDetailsDialog } from "@/components/shared/category-details-dialog";
import { Badge } from "@/components/ui/badge";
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
    session?.user?.role === "CUSTOMER" ? "/dashboard/request-pickup" : "/login";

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

  return (
    <div className="bg-[#f7f8f5]">
      <section className="border-b border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <p className="text-sm font-semibold text-emerald-700">Waste Categories</p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#11221a] sm:text-4xl lg:text-5xl">
                What we collect and how it is priced
              </h1>
              <p className="text-base leading-relaxed text-[#4f6258]">
                Browse accepted materials, view real-time per-kg collection rates, and check
                examples before scheduling a pickup.
              </p>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search categories or items..."
                className="h-10 bg-[#f7f8f5] pl-9 border-[#d6dfd7]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e0e6e0] bg-white"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="mt-auto h-9 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfd8cf] bg-white p-12 text-center space-y-2">
            <Layers className="mx-auto size-8 text-emerald-700/70" />
            <h2 className="text-base font-semibold text-[#11221a]">
              {categories.length === 0
                ? "No active categories yet"
                : "No categories match your search"}
            </h2>
            <p className="text-sm text-[#52655b]">
              {categories.length === 0
                ? "Active waste categories configured by the admin will appear here automatically."
                : "Try searching for another material or clear your search filter."}
            </p>
            {query ? (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setQuery("")}>
                Clear search
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((category, index) => (
              <motion.article
                key={category._id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e0e6e0] bg-white transition-shadow hover:shadow-md"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#edf3ee]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold text-[#11221a]">{category.name}</h2>
                    <Badge className="shrink-0 bg-[#edf3ee] text-emerald-800 hover:bg-[#edf3ee] border border-emerald-200/70">
                      ${category.pricePerKg.toFixed(2)} / kg
                    </Badge>
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#52655b]">
                    {category.description}
                  </p>

                  <div className="mt-4">
                    <p className="text-xs font-medium text-[#607369] mb-1.5">Accepted examples</p>
                    {category.examples.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {category.examples.slice(0, 3).map((example) => (
                          <span
                            key={example}
                            className="rounded-md bg-[#f3f6f3] px-2 py-1 text-xs text-[#2b4136]"
                          >
                            {example}
                          </span>
                        ))}
                        {category.examples.length > 3 ? (
                          <span className="rounded-md bg-[#f3f6f3] px-2 py-1 text-xs text-[#52655b]">
                            +{category.examples.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">View details for guidance</p>
                    )}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                    <Button
                      variant="outline"
                      className="h-9 border-[#d5dfd6]"
                      onClick={() => setManualSelection(category)}
                    >
                      View Details
                    </Button>
                    <Button
                      className="h-9 bg-emerald-700 text-white hover:bg-emerald-800"
                      nativeButton={false}
                      render={<Link href={pickupHref} />}
                    >
                      Request Pickup
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.article>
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
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-80 w-full rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <WasteCategoriesContent />
    </Suspense>
  );
}
