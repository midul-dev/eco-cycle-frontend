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
    title: "Weight-Verified Pricing",
    description:
      "Your final fee is calculated strictly from actual collected weight multiplied by the rate saved at request time.",
  },
  {
    icon: CalendarCheck,
    title: "Flexible Pickup Slots",
    description:
      "Select a preferred pickup date and time window instead of waiting for unpredictable neighborhood trucks.",
  },
  {
    icon: ShieldCheck,
    title: "Tracked Handoff & Proof",
    description:
      "Every collection moves through clear stages with assigned operators, collection notes, and proof images.",
  },
  {
    icon: Recycle,
    title: "Certified Recycling Flow",
    description:
      "Operators sort recyclable and non-recyclable weights at verified partner centers so nothing is double-counted.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: ClipboardList,
    title: "Submit Request",
    description: "Select waste categories, estimate weights, and pick your preferred slot.",
  },
  {
    step: "02",
    icon: ShieldCheck,
    title: "Admin Approves",
    description: "Our team reviews your request and assigns an active field operator.",
  },
  {
    step: "03",
    icon: Truck,
    title: "Operator Collects",
    description: "Your assigned crew weighs items accurately and logs collection proof.",
  },
  {
    step: "04",
    icon: CreditCard,
    title: "Customer Pays Fee",
    description: "Pay the verified final fee securely online via Stripe Checkout.",
  },
  {
    step: "05",
    icon: Recycle,
    title: "Sorted & Recycled",
    description: "Materials are processed at a partner recycling center and marked complete.",
  },
];

const RECYCLING_TIPS = [
  {
    title: "Rinse food containers",
    description: "A quick rinse keeps plastics, glass, and metals from contaminating paper streams.",
  },
  {
    title: "Flatten cardboard boxes",
    description: "Breaking down boxes saves vehicle space and speeds up weighing during pickup.",
  },
  {
    title: "Keep paper dry",
    description: "Bundle newspapers and cartons separately away from wet or organic waste.",
  },
  {
    title: "Check category examples",
    description: "Use our category details guide before booking so every item goes in the right stream.",
  },
];

const HIGHLIGHTS = [
  {
    value: "5",
    label: "Tracked workflow stages",
    detail: "From pickup request to verified recycling completion.",
  },
  {
    value: "100%",
    label: "Weight-based billing",
    detail: "Calculated server-side from actual weighed items.",
  },
  {
    value: "0",
    label: "Hidden collection fees",
    detail: "Per-kg rates are shown upfront before you book.",
  },
  {
    value: "Stripe",
    label: "Verified online payments",
    detail: "Payments are confirmed server-side with full receipts.",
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
    session?.user?.role === "CUSTOMER" ? "/dashboard/request-pickup" : "/login";

  return (
    <div className="bg-[#f7f8f5]">
      {/* 1. Hero Section */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 space-y-6 lg:col-span-6"
            >
              <p className="text-sm font-medium text-muted-foreground">
                Doorstep waste pickup and recycling
              </p>

              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-foreground lg:text-5xl">
                Doorstep pickups with weight-verified recycling
              </h1>

              <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground">
                Schedule collection for household recyclables, pay strictly by actual weighed
                kilograms, and track every load through sorting at partner recycling centers.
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

              <dl className="grid grid-cols-3 gap-4 border-t border-border pt-6">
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
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs text-muted-foreground">Payments</dt>
                  <dd className="text-sm font-semibold text-foreground">Stripe</dd>
                </div>
              </dl>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 lg:col-span-6"
            >
              <div className="overflow-hidden rounded-xl border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-recycling.jpg"
                  alt="Modern neighborhood waste collection van and sorted recycling bins"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Dynamic Waste Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="text-sm font-semibold text-emerald-700">Waste Categories</p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
              Accepted materials ready for pickup
            </h2>
            <p className="text-sm leading-relaxed text-[#52655b]">
              Pulled live from Eco Cycle&apos;s active catalog so rates and items stay accurate.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-fit border-[#d2dcd3]"
            nativeButton={false}
            render={<Link href="/waste-categories" />}
          >
            View All Categories
            <ArrowRight className="size-4" />
          </Button>
        </div>

        {error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e0e6e0] bg-white"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="flex flex-1 flex-col gap-2.5 p-5">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="mt-auto h-9 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfd8cf] bg-white p-12 text-center space-y-2">
            <Layers className="mx-auto size-8 text-emerald-700/70" />
            <h3 className="text-base font-semibold text-[#11221a]">
              No active waste categories yet
            </h3>
            <p className="text-sm text-[#52655b]">
              Once categories are published from the admin panel, they will appear here live.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((category, index) => (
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
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#11221a]">{category.name}</h3>
                    <Badge className="shrink-0 bg-[#edf3ee] text-emerald-800 hover:bg-[#edf3ee] border border-emerald-200/70">
                      ${category.pricePerKg.toFixed(2)}/kg
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#52655b]">
                    {category.description}
                  </p>
                  <div className="mt-auto pt-5">
                    <Button
                      variant="outline"
                      className="w-full h-9 border-[#d5dfd6] text-[#1a2e24]"
                      onClick={() => setSelectedCategory(category)}
                    >
                      Learn More
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Why Choose Us */}
      <section className="border-y border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="text-sm font-semibold text-emerald-700">Why Choose Eco Cycle</p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
              Built for clarity from pickup to processing
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(({ icon: Icon, title, description }, index) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className="flex h-full flex-col rounded-2xl border border-[#e3e9e3] bg-[#f7f8f5] p-6"
              >
                <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
                  <Icon className="size-5" />
                </span>
                <h3 className="text-base font-semibold text-[#11221a]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#52655b]">{description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works (5 Steps) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl space-y-2 mb-10">
          <p className="text-sm font-semibold text-emerald-700">How It Works</p>
          <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
            Five steps from request to verified recycling
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {HOW_IT_WORKS_STEPS.map(({ step, icon: Icon, title, description }, index) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              className="flex h-full flex-col rounded-2xl border border-[#e0e6e0] bg-white p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-lg bg-[#edf3ee] text-emerald-800">
                  <Icon className="size-4" />
                </span>
                <span className="text-xs font-semibold tabular-nums text-[#7b9085]">{step}</span>
              </div>
              <h3 className="text-sm font-semibold text-[#11221a]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52655b]">{description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 5. Recycling Awareness */}
      <section className="border-y border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#dfe6df] bg-[#edf3ee]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/recycling-sorting.jpg"
                  alt="Sorted plastic bottles, kraft cardboard, glass jars, and aluminum cans"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-emerald-700">Recycling Awareness</p>
                <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
                  Better sorting at home keeps more material recyclable
                </h2>
                <p className="text-sm leading-relaxed text-[#52655b] max-w-2xl">
                  Small preparation habits drastically reduce contamination so our partner centers
                  can recover clean plastic, paper, metal, and glass instead of sending mixed loads
                  to landfill.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {RECYCLING_TIPS.map((tip) => (
                  <div
                    key={tip.title}
                    className="flex h-full items-start gap-3 rounded-xl border border-[#e5ebe5] bg-[#f7f8f5] p-4"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#11221a]">{tip.title}</h3>
                      <p className="text-xs leading-relaxed text-[#52655b]">{tip.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Sustainability Highlights */}
      <section className="bg-[#122a1f] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#244435] bg-[#173527] p-6 space-y-2"
              >
                <p className="text-3xl font-semibold tracking-tight text-emerald-300">
                  {item.value}
                </p>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="text-xs leading-relaxed text-[#a9c2b5]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ & Call to Action */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-5">
            <p className="text-sm font-semibold text-emerald-700">Frequently Asked Questions</p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
              Answers before your first pickup
            </h2>
            <p className="text-sm leading-relaxed text-[#52655b]">
              Clear policies around rates, weighing, scheduling, and cancellations.
            </p>
          </div>

          <div className="rounded-2xl border border-[#e0e6e0] bg-white px-5 py-2 lg:col-span-7">
            <Accordion defaultValue={["pricing"]}>
              {FAQS.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger className="py-4 text-sm font-medium text-[#11221a] hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-[#52655b]">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>

        <div className="mt-16 rounded-2xl border border-emerald-200 bg-[#edf3ee] p-8 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-[#11221a]">
                Ready to schedule your next pickup?
              </h2>
              <p className="text-sm leading-relaxed text-[#465b50]">
                Create a free customer account or log in to book a collection slot in minutes.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="h-11 bg-emerald-700 px-6 text-white hover:bg-emerald-800"
                nativeButton={false}
                render={<Link href={pickupHref} />}
              >
                Request Waste Pickup
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 border-[#c3d3c6] bg-white px-6 text-[#1a2e24]"
                nativeButton={false}
                render={<Link href="/about" />}
              >
                Learn About Us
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
