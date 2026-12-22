"use client";

import {
  ArrowRight,
  CalendarCheck,
  Check,
  CreditCard,
  Layers,
  Recycle,
  Scale,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";

const OUR_SERVICES = [
  {
    icon: CalendarCheck,
    title: "Doorstep pickup scheduling",
    description:
      "Book a pickup from your home using active service areas, preferred dates, and structured two-hour time slots.",
    points: [
      "Choose a convenient date and time window",
      "Add pickup address and access instructions",
      "Cancel before collection starts if plans change",
    ],
  },
  {
    icon: Scale,
    title: "On-site weight verification",
    description:
      "Field operators weigh each collected item accurately so your final bill reflects real kilograms, never estimates.",
    points: [
      "Rates snapshot when your request is created",
      "Final fee calculated from actual weighed totals",
      "No hidden pickup or handling charges",
    ],
  },
  {
    icon: Layers,
    title: "Multi-category collection",
    description:
      "Include multiple accepted waste streams in a single pickup request with item descriptions and optional photos.",
    points: [
      "Separate estimated weights per category",
      "Optional photos help operators prepare",
      "Live accepted rates listed on the Categories page",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Request tracking and proof",
    description:
      "Monitor every collection from submission to completion with clear status stages and operator documentation.",
    points: [
      "Assigned operator details and schedule updates",
      "Collection notes and optional proof image",
      "In-app notifications at key milestones",
    ],
  },
  {
    icon: CreditCard,
    title: "Secure online billing",
    description:
      "Pay only after your waste has been collected and weighed, using server-verified Stripe Checkout payments.",
    points: [
      "Pay when status reaches awaiting payment",
      "Verified transaction receipts and history",
      "Retry safely if a checkout session expires",
    ],
  },
  {
    icon: Recycle,
    title: "Recycling center processing",
    description:
      "Collected materials are routed to verified partner recycling centers where outputs are sorted and recorded.",
    points: [
      "Recyclable and non-recyclable weights separated",
      "Totals match actual collected weight",
      "Processing notes visible once completed",
    ],
  },
];

const SERVICE_STANDARDS = [
  {
    step: "01",
    title: "Built for households",
    description:
      "A single dashboard to schedule pickups, review final fees, pay online, and check recycling outcomes.",
  },
  {
    step: "02",
    title: "Transparent pricing",
    description:
      "Estimated fees help you plan upfront while actual weighed kilograms determine the final payable amount.",
  },
  {
    step: "03",
    title: "Accountable processing",
    description:
      "Requests only close as completed once every collected item is sorted and logged at a recycling center.",
  },
];

const PIPELINE_STAGES = [
  {
    step: "01",
    actor: "Household",
    status: "REQUESTED",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    detail: "Selects categories, estimates weights, and picks a slot",
  },
  {
    step: "02",
    actor: "Admin triage",
    status: "APPROVED",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    detail: "Reviews request and assigns an active operator",
  },
  {
    step: "03",
    actor: "Field operator",
    status: "SCHEDULED",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    detail: "Confirms slot, weighs items, and records proof",
  },
  {
    step: "04",
    actor: "Stripe billing",
    status: "AWAITING_PAYMENT",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    detail: "Charges exact server-calculated final fee",
  },
  {
    step: "05",
    actor: "Recycling center",
    status: "COMPLETED",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    detail: "Logs recyclable and residual weights to close",
  },
];

const SAMPLE_ITEMS = [
  { name: "Plastic", weightKg: 5.0, rate: 0.5, subtotal: 2.5 },
  { name: "Cardboard", weightKg: 2.0, rate: 0.4, subtotal: 0.8 },
];

const SAMPLE_TOTAL_KG = 7.0;
const SAMPLE_TOTAL_FEE = 3.3;
const SAMPLE_RECYCLABLE_KG = 5.8;
const SAMPLE_NON_RECYCLABLE_KG = 1.2;
const SAMPLE_RECYCLABLE_PCT = (SAMPLE_RECYCLABLE_KG / SAMPLE_TOTAL_KG) * 100;

export default function ServicesPage() {
  const { data: session } = useSession();
  const pickupHref =
    session?.user?.role === "CUSTOMER"
      ? "/dashboard/request-pickup"
      : "/login?callbackUrl=%2Fdashboard%2Frequest-pickup";

  return (
    <div className="bg-background">
      {/* Header */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <p className="text-sm font-medium text-muted-foreground">Our services</p>
              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Structured waste collection and verified recycling
              </h1>
              <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground">
                Eco Cycle handles the full path from doorstep scheduling to verified recycling
                center sorting. To browse accepted materials and live per-kg rates, visit the waste
                categories catalog.
              </p>
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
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
                  render={<Link href="/waste-categories" />}
                >
                  View waste categories
                </Button>
              </div>
            </div>

            {/* Illustrative Request Ledger Preview */}
            <div className="min-w-0 lg:col-span-6">
              <figure className="rounded-xl border border-border bg-background p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">
                      How one pickup is calculated
                    </p>
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      Sample ledger
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="shrink-0 rounded-md border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                  >
                    COMPLETED
                  </Badge>
                </div>

                <div className="overflow-x-auto border-t border-border py-4">
                  <div className="min-w-[272px]">
                    <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-3 text-xs font-medium text-muted-foreground sm:gap-x-5">
                      <span>Material</span>
                      <span className="text-right">Weight</span>
                      <span className="text-right">Rate</span>
                      <span className="text-right">Amount</span>
                    </div>
                    <ul className="space-y-2 text-xs sm:text-sm">
                      {SAMPLE_ITEMS.map((item) => (
                        <li
                          key={item.name}
                          className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-3 tabular-nums sm:gap-x-5"
                        >
                          <span className="min-w-0 truncate font-medium text-foreground">
                            {item.name}
                          </span>
                          <span className="whitespace-nowrap text-right text-muted-foreground">
                            {item.weightKg.toFixed(1)} kg
                          </span>
                          <span className="whitespace-nowrap text-right text-muted-foreground">
                            ${item.rate.toFixed(2)}
                          </span>
                          <span className="whitespace-nowrap text-right font-medium text-foreground">
                            ${item.subtotal.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-3 border-t border-border pt-3 text-xs tabular-nums sm:gap-x-5 sm:text-sm">
                      <span className="min-w-0 font-semibold text-foreground">
                        Verified total
                      </span>
                      <span className="whitespace-nowrap text-right font-medium text-foreground">
                        {SAMPLE_TOTAL_KG.toFixed(1)} kg
                      </span>
                      <span className="whitespace-nowrap text-right text-muted-foreground">—</span>
                      <span className="whitespace-nowrap text-right font-semibold text-foreground">
                        ${SAMPLE_TOTAL_FEE.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">
                      Sorting reconciliation
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {SAMPLE_RECYCLABLE_KG.toFixed(1)} + {SAMPLE_NON_RECYCLABLE_KG.toFixed(1)} ={" "}
                      {SAMPLE_TOTAL_KG.toFixed(1)} kg
                    </span>
                  </div>
                  <div
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
                    role="img"
                    aria-label="Illustrative split showing 5.8 kg recyclable and 1.2 kg non-recyclable out of 7.0 kg"
                  >
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${SAMPLE_RECYCLABLE_PCT.toFixed(1)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      Recyclable {SAMPLE_RECYCLABLE_KG.toFixed(1)} kg (
                      {Math.round(SAMPLE_RECYCLABLE_PCT)}%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <span
                        className="size-2 shrink-0 rounded-full bg-slate-300"
                        aria-hidden="true"
                      />
                      Residual {SAMPLE_NON_RECYCLABLE_KG.toFixed(1)} kg (
                      {100 - Math.round(SAMPLE_RECYCLABLE_PCT)}%)
                    </span>
                  </div>
                </div>

                <figcaption className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  Formula enforced final fee equals weighed kg × snapshotted unit
                  price.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Connected End-to-End Pipeline Diagram */}
      <section className="border-b border-border bg-muted">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-[60ch] space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Request lifecycle</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              One tracked flow across every handoff
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Request status and payment status stay strictly separated so each stage is auditable.
            </p>
          </div>

          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
            {PIPELINE_STAGES.map((stage, index) => (
              <li key={stage.step} className="relative min-w-0 space-y-3">
                {index < PIPELINE_STAGES.length - 1 ? (
                  <span
                    className="pointer-events-none absolute -right-2 left-9 top-3.5 hidden h-px bg-slate-300 lg:block"
                    aria-hidden="true"
                  />
                ) : null}
                <div className="relative z-10 flex items-center gap-2.5 lg:block lg:space-y-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-card font-mono text-xs font-medium tabular-nums text-foreground">
                    {stage.step}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-foreground">{stage.actor}</p>
                    <Badge
                      variant="outline"
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${stage.badgeClass}`}
                    >
                      {stage.status}
                    </Badge>
                  </div>
                </div>
                <p className="pl-9 text-sm leading-relaxed text-muted-foreground lg:pl-0">
                  {stage.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Static Our Services Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 max-w-[60ch] space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Service scope</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            What we provide
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Six core services designed to keep household recycling scheduled, fair, and traceable.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {OUR_SERVICES.map(({ icon: Icon, title, description, points }) => (
            <article
              key={title}
              className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-6"
            >
              <Icon className="mb-4 size-[18px] text-muted-foreground" strokeWidth={1.75} />
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              <div className="mt-auto pt-5">
                <ul className="space-y-2.5 border-t border-border pt-4 text-sm">
                  {points.map((point) => (
                    <li key={point} className="flex min-w-0 items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                      <span className="min-w-0 leading-snug text-muted-foreground">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Service Standards */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <figure className="min-w-0 lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src="/images/our-service.jpeg"
                  alt="Sorted clear plastic bottles, flattened cardboard, glass jars, and aluminum cans arranged in rows"
                  width={1152}
                  height={864}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  className="block h-full w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 text-xs text-muted-foreground">
                Separated streams reduce contamination during partner center sorting.
              </figcaption>
            </figure>

            <div className="min-w-0 space-y-8 lg:col-span-7">
              <div className="max-w-[56ch] space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Operating standards</p>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  How our service stays accountable
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground">
                  Every request follows the same documented rules from booking to final processing.
                </p>
              </div>

              <div className="space-y-6">
                {SERVICE_STANDARDS.map((item) => (
                  <div
                    key={item.step}
                    className="grid min-w-0 gap-1.5 border-t border-border pt-5 sm:grid-cols-12 sm:gap-4"
                  >
                    <p className="font-mono text-xs font-medium tabular-nums text-muted-foreground sm:col-span-1 sm:pt-0.5">
                      {item.step}
                    </p>
                    <div className="min-w-0 space-y-1 sm:col-span-11">
                      <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10">
          <div className="min-w-0 max-w-[56ch] space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Looking for accepted materials and per-kg rates?
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              All active waste categories, accepted item examples, and live pricing are listed on
              the categories page.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              nativeButton={false}
              render={<Link href="/waste-categories" />}
            >
              Browse categories
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              nativeButton={false}
              render={<Link href={pickupHref} />}
            >
              Request pickup
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
