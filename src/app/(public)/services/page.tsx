"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, PackageCheck, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CategoryDetailsDialog } from "@/components/shared/category-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import {
  useActiveCategories,
  type PublicWasteCategory,
} from "@/lib/use-active-categories";

const SERVICE_STANDARDS = [
  {
    icon: Truck,
    title: "Doorstep Scheduled Pickup",
    description: "Choose a preferred date and time slot that matches your household routine.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Weighing & Billing",
    description: "Operators record actual weight on collection with transparent per-kg pricing.",
  },
  {
    icon: RefreshCw,
    title: "Responsible Sorting",
    description: "Collected materials are routed to verified recycling centers for proper recovery.",
  },
];

export default function ServicesPage() {
  const { data: session } = useSession();
  const { categories, loading, error, refetch } = useActiveCategories();
  const [selectedCategory, setSelectedCategory] = useState<PublicWasteCategory | null>(null);

  const pickupHref =
    session?.user?.role === "CUSTOMER" ? "/dashboard/request-pickup" : "/login";

  return (
    <div className="bg-[#f7f8f5]">
      <section className="border-b border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm font-semibold text-emerald-700">Collection Services</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#11221a] sm:text-4xl lg:text-5xl">
              Scheduled pickup for every recyclable waste stream
            </h1>
            <p className="text-base leading-relaxed text-[#4f6258]">
              Every pickup service below is driven directly by our active waste categories, with
              clear per-kg pricing and verified recycling handoff.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3 mb-14">
          {SERVICE_STANDARDS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex h-full flex-col rounded-2xl border border-[#e0e6e0] bg-white p-6"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#edf3ee] text-emerald-800 mb-4">
                <Icon className="size-5" />
              </span>
              <h2 className="text-base font-semibold text-[#11221a]">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52655b]">{description}</p>
            </div>
          ))}
        </div>

        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#11221a]">
              Available Pickup Services
            </h2>
            <p className="mt-1 text-sm text-[#52655b]">
              Live list synced from active Eco Cycle waste categories.
            </p>
          </div>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:underline"
          >
            Compare rates &amp; examples
            <ArrowRight className="size-4" />
          </Link>
        </div>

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
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="mt-auto h-9 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfd8cf] bg-white p-12 text-center space-y-2">
            <PackageCheck className="mx-auto size-8 text-emerald-700/70" />
            <h3 className="text-base font-semibold text-[#11221a]">
              No active services available yet
            </h3>
            <p className="text-sm text-[#52655b]">
              Check back soon once waste categories are activated by the administrator.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, index) => (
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
                    <h3 className="text-lg font-semibold text-[#11221a]">
                      {category.name} Collection
                    </h3>
                    <Badge className="shrink-0 bg-[#edf3ee] text-emerald-800 hover:bg-[#edf3ee] border border-emerald-200/70">
                      ${category.pricePerKg.toFixed(2)}/kg
                    </Badge>
                  </div>

                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#52655b]">
                    {category.description}
                  </p>

                  {category.examples.length > 0 ? (
                    <ul className="mt-4 space-y-1.5 text-xs text-[#3b4e44]">
                      {category.examples.slice(0, 3).map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-700" />
                          <span className="truncate">{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                    <Button
                      variant="outline"
                      className="h-9 border-[#d5dfd6]"
                      onClick={() => setSelectedCategory(category)}
                    >
                      Details
                    </Button>
                    <Button
                      className="h-9 bg-emerald-700 text-white hover:bg-emerald-800"
                      nativeButton={false}
                      render={<Link href={pickupHref} />}
                    >
                      Request Pickup
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      <CategoryDetailsDialog
        category={selectedCategory}
        pickupHref={pickupHref}
        onClose={() => setSelectedCategory(null)}
      />
    </div>
  );
}
