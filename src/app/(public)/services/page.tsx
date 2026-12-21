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
import Link from "next/link";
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

export default function ServicesPage() {
  const { data: session } = useSession();
  const pickupHref =
    session?.user?.role === "CUSTOMER" ? "/dashboard/request-pickup" : "/login";

  return (
    <div className="bg-background">
      {/* Header */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-[62ch] space-y-5">
            <p className="text-sm font-medium text-muted-foreground">Our services</p>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-foreground lg:text-5xl">
              Structured waste collection and verified recycling
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Eco Cycle handles the full path from doorstep scheduling to verified recycling center
              sorting. To browse accepted materials and live per-kg rates, visit the waste
              categories catalog.
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <Button
                size="lg"
                className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                nativeButton={false}
                render={<Link href={pickupHref} />}
              >
                Request waste pickup
                <ArrowRight className="size-4" strokeWidth={1.75} />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted"
                nativeButton={false}
                render={<Link href="/waste-categories" />}
              >
                View waste categories
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Static Our Services Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-12 max-w-[60ch] space-y-2">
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
              className="flex h-full flex-col rounded-xl border border-border bg-card p-6"
            >
              <Icon className="mb-4 size-5 text-primary" strokeWidth={1.75} />
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              <ul className="mt-5 space-y-2 border-t border-border pt-4 text-sm text-foreground">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      strokeWidth={1.75}
                    />
                    <span className="min-w-0 leading-snug text-muted-foreground">{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Service Standards */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mb-10 max-w-[60ch] space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              How our service stays accountable
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Every request follows the same documented rules from booking to final processing.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {SERVICE_STANDARDS.map((item) => (
              <div key={item.step} className="border-t border-border pt-5 space-y-2">
                <p className="text-xs font-medium tabular-nums text-muted-foreground">
                  {item.step}
                </p>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[56ch] space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Looking for accepted materials and per-kg rates?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              All active waste categories, accepted item examples, and live pricing are listed on
              the categories page.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row shrink-0">
            <Button
              size="lg"
              className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              nativeButton={false}
              render={<Link href="/waste-categories" />}
            >
              Browse categories
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted"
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
