import { ArrowRight, Building2, Home, Leaf, ShieldCheck, Target, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const PILLARS = [
  {
    step: "01",
    icon: Home,
    title: "Households and customers",
    description:
      "Schedule pickups in minutes, choose waste categories clearly, track request status, and pay transparent weight-verified fees online.",
  },
  {
    step: "02",
    icon: Truck,
    title: "Field operators",
    description:
      "Receive assigned jobs, confirm pickup schedules, weigh collected items accurately, and document collection proof and recycling outcomes.",
  },
  {
    step: "03",
    icon: Building2,
    title: "Recycling centers",
    description:
      "Partner facilities process sorted streams so recyclable weight is separated, recorded, and kept out of local landfills.",
  },
];

const COMMITMENTS = [
  {
    icon: Target,
    title: "Our mission",
    description:
      "Make responsible waste disposal straightforward, traceable, and fair for urban neighborhoods by replacing informal guesswork with structured pickups.",
  },
  {
    icon: Leaf,
    title: "Our vision",
    description:
      "Build cleaner cities where household recyclables routinely return into productive material loops instead of overflowing dumpsites.",
  },
  {
    icon: ShieldCheck,
    title: "Environmental commitment",
    description:
      "Every collection tracks actual collected weight alongside recyclable and non-recyclable totals so diversion progress stays honest and measurable.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-background">
      {/* Header */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <p className="text-sm font-medium text-muted-foreground">About Eco Cycle</p>
              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Connecting communities to accountable recycling
              </h1>
              <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground">
                Eco Cycle coordinates doorstep waste collection between households, scheduled field
                operators, and verified recycling centers.
              </p>
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  nativeButton={false}
                  render={<Link href="/services" />}
                >
                  Explore services
                  <ArrowRight className="size-4" strokeWidth={1.75} />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-11 rounded-lg border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  nativeButton={false}
                  render={<Link href="/waste-categories" />}
                >
                  View categories
                </Button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src="/images/about-us.jpeg"
                  alt="Solar-canopied community recycling station with sorted bins for cardboard, paper, glass, plastic, and organic waste"
                  width={2688}
                  height={1512}
                  priority
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="block h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Commitment */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-8 md:grid-cols-3">
          {COMMITMENTS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="min-w-0 space-y-3 border-t border-border pt-6">
              <Icon className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
              <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Three-Party Coordination */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mb-10 max-w-2xl space-y-2">
            <p className="text-sm font-medium text-muted-foreground">How we connect everyone</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              One transparent chain from doorstep to recycling center
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PILLARS.map(({ step, icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex h-full min-w-0 flex-col rounded-xl border border-border bg-background p-6"
              >
                <div className="mb-5 flex items-center justify-between gap-2">
                  <Icon className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
                  <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                    {step}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Policies */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          <div
            id="privacy"
            className="min-w-0 scroll-mt-24 space-y-2 rounded-xl border border-border bg-card p-6 sm:p-8"
          >
            <h2 className="text-base font-semibold text-foreground">Privacy policy</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Eco Cycle stores only the contact, address, and pickup details needed to coordinate
              collections and billing. Account credentials are secured by Better Auth, and payment
              details are processed directly through Stripe.
            </p>
          </div>
          <div
            id="terms"
            className="min-w-0 scroll-mt-24 space-y-2 rounded-xl border border-border bg-card p-6 sm:p-8"
          >
            <h2 className="text-base font-semibold text-foreground">Terms of service</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Customers are responsible for listing accurate waste types and ensuring safe access
              during scheduled slots. Final collection fees are calculated strictly from verified
              actual weight multiplied by the rate captured at request creation.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
