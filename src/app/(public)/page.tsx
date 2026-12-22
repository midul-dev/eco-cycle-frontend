"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Layers,
  Recycle,
  Scale,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CategoryDetailsDialog } from "@/components/shared/category-details-dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import {
  useActiveCategories,
  type PublicWasteCategory,
} from "@/lib/use-active-categories";

const BENEFITS = [
  {
    icon: Scale,
    title: "Weight-verified pricing",
    description:
      "Your final fee is calculated strictly from actual collected weight multiplied by the rate saved at request time.",
  },
  {
    icon: CalendarCheck,
    title: "Flexible pickup slots",
    description:
      "Select a preferred pickup date and time window instead of waiting for unpredictable neighborhood trucks.",
  },
  {
    icon: ShieldCheck,
    title: "Tracked handoff and proof",
    description:
      "Every collection moves through clear stages with assigned operators, collection notes, and proof images.",
  },
  {
    icon: Recycle,
    title: "Certified recycling flow",
    description:
      "Operators sort recyclable and non-recyclable weights at verified partner centers so nothing is double-counted.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: ClipboardList,
    title: "Submit request",
    description: "Select waste categories, estimate weights, and pick your preferred slot",
  },
  {
    step: "02",
    icon: ShieldCheck,
    title: "Admin approves",
    description: "Our team reviews your request and assigns an active field operator",
  },
  {
    step: "03",
    icon: Truck,
    title: "Operator collects",
    description: "Your assigned crew weighs items accurately and logs collection proof",
  },
  {
    step: "04",
    icon: CreditCard,
    title: "Customer pays fee",
    description: "Pay the verified final fee securely online via Stripe Checkout",
  },
  {
    step: "05",
    icon: Recycle,
    title: "Sorted and recycled",
    description: "Materials are processed at a partner recycling center and marked complete",
  },
];

const RECYCLING_TIPS = [
  {
    title: "Rinse food containers",
    description: "A quick rinse keeps plastics, glass, and metals from contaminating paper streams",
  },
  {
    title: "Flatten cardboard boxes",
    description: "Breaking down boxes saves vehicle space and speeds up weighing during pickup",
  },
  {
    title: "Keep paper dry",
    description: "Bundle newspapers and cartons separately away from wet or organic waste",
  },
  {
    title: "Check category examples",
    description: "Use our category details guide before booking so every item goes in the right stream",
  },
];

const HIGHLIGHTS = [
  {
    value: "5",
    label: "Tracked workflow stages",
    detail: "From pickup request to verified recycling completion",
  },
  {
    value: "100%",
    label: "Weight-based billing",
    detail: "Calculated server-side from actual weighed items",
  },
  {
    value: "0",
    label: "Hidden collection fees",
    detail: "Per-kg rates are shown upfront before you book",
  },
  {
    value: "Stripe",
    label: "Verified online payments",
    detail: "Payments are confirmed server-side with full receipts",
  },
];

const FAQS = [
  {
    id: "pricing",
    question: "How is my final pickup fee calculated?",
    answer:
      "When you create a request, Eco Cycle snapshots the current per-kg rate for each selected category. After collection, the operator records the actual weight and the backend calculates your exact final fee.",
  },
  {
    id: "payment",
    question: "When do I pay for a waste collection?",
    answer:
      "You only pay after your waste has been collected and weighed, once the request moves to Awaiting Payment. All online payments run securely through Stripe Checkout.",
  },
  {
    id: "cancel",
    question: "Can I cancel a scheduled pickup request?",
    answer:
      "Yes. You can cancel a request while its status is Requested, Approved, or Scheduled. Once waste collection begins, cancellations are locked.",
  },
  {
    id: "categories",
    question: "How do I know which materials are accepted?",
    answer:
      "Visit the Waste Categories page and open any category's details modal to inspect accepted item examples and the current rate per kilogram.",
  },
];

export default function HomePage() {
  const { data: session } = useSession();
  const { categories, loading, error, refetch } = useActiveCategories();
  const [selectedCategory, setSelectedCategory] = useState<PublicWasteCategory | null>(null);

  const pickupHref =
    session?.user?.role === "CUSTOMER"
      ? "/dashboard/request-pickup"
      : "/login?callbackUrl=%2Fdashboard%2Frequest-pickup";

  return (
    <div className="bg-background">
      {/* 1. Hero Section */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 space-y-6 lg:col-span-5"
            >
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Recycle className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <span className="truncate">Doorstep waste pickup and recycling</span>
              </div>

              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Doorstep pickups with weight-verified recycling
              </h1>

              <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground">
                Schedule collection for household recyclables, pay strictly by actual weighed
                kilograms, and track every load to partner recycling centers.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  nativeButton={false}
                  render={<Link href={pickupHref} />}
                >
                  Request waste pickup
                  <ArrowRight className="size-4" strokeWidth={1.75} />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  nativeButton={false}
                  render={<Link href="/services" />}
                >
                  Explore services
                </Button>
              </div>

              <dl className="grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-3">
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs text-muted-foreground">Workflow</dt>
                  <dd className="text-sm font-semibold tabular-nums text-foreground">
                    5 stages
                  </dd>
                </div>
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs text-muted-foreground">Billing</dt>
                  <dd className="text-sm font-semibold tabular-nums text-foreground">
                    Per kg rate
                  </dd>
                </div>
                <div className="col-span-2 min-w-0 space-y-1 sm:col-span-1">
                  <dt className="text-xs text-muted-foreground">Payments</dt>
                  <dd className="text-sm font-semibold text-foreground">Stripe</dd>
                </div>
              </dl>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 lg:col-span-7"
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src="/images/hero-recycling.jpg"
                  alt="Eco Cycle waste collection truck and operators sorting household recycling bins"
                  width={2688}
                  height={1512}
                  priority
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="block h-full w-full object-cover"
                />
                <div className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-900 backdrop-blur-sm sm:bottom-4 sm:left-4">
                  <Scale className="size-4 shrink-0 text-slate-600" strokeWidth={1.75} />
                  <span className="truncate">Weighed on pickup · Verified per kg</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Dynamic Waste Categories */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Waste categories</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Accepted materials ready for pickup
            </h2>
            <p className="max-w-[56ch] text-base leading-relaxed text-muted-foreground">
              Pulled live from Eco Cycle&apos;s active catalog so rates and items stay accurate.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-10 w-fit rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            nativeButton={false}
            render={<Link href="/waste-categories" />}
          >
            View all categories
            <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.75} />
          </Button>
        </div>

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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="mt-auto h-10 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="space-y-2 rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <Layers className="mx-auto size-5 text-muted-foreground" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-foreground">
              No active waste categories yet
            </h3>
            <p className="text-sm text-muted-foreground">
              Once categories are published from the admin panel, they will appear here live.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((category) => (
              <article
                key={category._id}
                className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <h3 className="min-w-0 text-sm font-semibold text-foreground">
                      {category.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className="shrink-0 rounded-md border-border bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-foreground"
                    >
                      ${category.pricePerKg.toFixed(2)}/kg
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                  <div className="mt-auto pt-5">
                    <Button
                      variant="outline"
                      className="h-10 w-full rounded-lg border-border bg-card text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      onClick={() => setSelectedCategory(category)}
                    >
                      Learn more
                      <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Why Choose Us */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mb-10 max-w-2xl space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Why Eco Cycle</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Built for clarity from pickup to processing
            </h2>
          </div>

          <div className="grid gap-8 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="min-w-0 space-y-3">
                <Icon className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
                <h3 className="text-base font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works (5 Steps) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 max-w-2xl space-y-2">
          <p className="text-sm font-medium text-muted-foreground">How it works</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Five steps from request to verified recycling
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map(({ step, icon: Icon, title, description }) => (
            <div
              key={step}
              className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-5"
            >
              <div className="mb-5 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                  {step}
                </span>
                <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />
              </div>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Recycling Awareness */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/recycling-sorting.jpg"
                  alt="Sorted plastic bottles, kraft cardboard, glass jars, and aluminum cans"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>

            <div className="min-w-0 space-y-8 lg:col-span-7">
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Recycling awareness</p>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Better sorting at home keeps more material recyclable
                </h2>
                <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground">
                  Small preparation habits reduce contamination so partner centers can recover
                  clean plastic, paper, metal, and glass instead of sending mixed loads to landfill.
                </p>
              </div>

              <div className="grid gap-x-8 gap-y-6 border-t border-border pt-6 sm:grid-cols-2">
                {RECYCLING_TIPS.map((tip) => (
                  <div key={tip.title} className="flex min-w-0 items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-sm font-semibold text-foreground">{tip.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {tip.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Sustainability Highlights */}
      <section className="border-b border-border bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="min-w-0 space-y-1.5 border-t border-border pt-5"
              >
                <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {item.value}
                </p>
                <p className="text-sm font-semibold text-foreground">{item.label}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ & Call to Action */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 space-y-3 lg:col-span-5">
            <p className="text-sm font-medium text-muted-foreground">Frequently asked questions</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Answers before your first pickup
            </h2>
            <p className="max-w-[40ch] text-base leading-relaxed text-muted-foreground">
              Clear policies around rates, weighing, scheduling, and cancellations.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-border bg-card px-6 py-1 lg:col-span-7">
            <Accordion defaultValue={["pricing"]}>
              {FAQS.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger className="min-h-12 py-4 text-left text-sm font-medium text-foreground hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>

        <div className="mt-16 rounded-xl border border-border bg-card p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-xl space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                Ready to schedule your next pickup?
              </h2>
              <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground">
                Create a free customer account or log in to book a collection slot in minutes.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                nativeButton={false}
                render={<Link href={pickupHref} />}
              >
                Request waste pickup
                <ArrowRight className="size-4" strokeWidth={1.75} />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                nativeButton={false}
                render={<Link href="/about" />}
              >
                About Eco Cycle
              </Button>
            </div>
          </div>
        </div>
      </section>

      <CategoryDetailsDialog
        category={selectedCategory}
        pickupHref={pickupHref}
        onClose={() => setSelectedCategory(null)}
      />
    </div>
  );
}
