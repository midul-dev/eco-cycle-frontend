import { ArrowRight, Building2, Home, Leaf, ShieldCheck, Target, Truck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const PILLARS = [
  {
    icon: Home,
    title: "Households & Customers",
    description:
      "Schedule pickups in minutes, choose waste categories clearly, track request status, and pay transparent weight-verified fees online.",
  },
  {
    icon: Truck,
    title: "Field Operators",
    description:
      "Receive assigned jobs, confirm pickup schedules, weigh collected items accurately, and document collection proof and recycling outcomes.",
  },
  {
    icon: Building2,
    title: "Recycling Centers",
    description:
      "Partner facilities process sorted streams so recyclable weight is separated, recorded, and kept out of local landfills.",
  },
];

const COMMITMENTS = [
  {
    icon: Target,
    title: "Our Mission",
    description:
      "Make responsible waste disposal effortless, traceable, and fair for urban neighborhoods by replacing informal guesswork with structured pickups.",
  },
  {
    icon: Leaf,
    title: "Our Vision",
    description:
      "Build cleaner cities where household recyclables routinely return into productive material loops instead of overflowing dumpsites.",
  },
  {
    icon: ShieldCheck,
    title: "Environmental Commitment",
    description:
      "Every collection tracks actual collected weight alongside recyclable and non-recyclable totals so diversion progress stays honest and measurable.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-[#f7f8f5]">
      <section className="border-b border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-7">
              <p className="text-sm font-semibold text-emerald-700">About Eco Cycle</p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#11221a] sm:text-4xl lg:text-5xl">
                Connecting communities to accountable recycling
              </h1>
              <p className="text-base leading-relaxed text-[#4f6258] max-w-2xl">
                Eco Cycle is a smart waste collection and recycling coordination platform designed
                to close the gap between household waste generation, scheduled pickup crews, and
                verified processing facilities.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  className="h-10 bg-emerald-700 text-white hover:bg-emerald-800 px-5"
                  nativeButton={false}
                  render={<Link href="/services" />}
                >
                  Explore Services
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-10 border-[#cfd9d0] px-5"
                  nativeButton={false}
                  render={<Link href="/waste-categories" />}
                >
                  View Waste Categories
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#e0e6e0] bg-[#edf3ee]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/recycling-sorting.jpg"
                  alt="Neatly sorted household plastic, cardboard, glass, and aluminum recyclables"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {COMMITMENTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex h-full flex-col rounded-2xl border border-[#e0e6e0] bg-white p-6"
            >
              <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-[#edf3ee] text-emerald-800">
                <Icon className="size-5" />
              </span>
              <h2 className="text-lg font-semibold text-[#11221a]">{title}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#52655b]">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-[#e4e9e4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="text-sm font-semibold text-emerald-700">How We Connect Everyone</p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#11221a] sm:text-3xl">
              One transparent chain from doorstep to recycling center
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, description }, index) => (
              <div
                key={title}
                className="flex h-full flex-col rounded-2xl bg-[#f7f8f5] border border-[#e4e9e4] p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-[#7a8f84]">0{index + 1}</span>
                </div>
                <h3 className="text-base font-semibold text-[#11221a]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#52655b]">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div id="privacy" className="scroll-mt-24 rounded-2xl border border-[#e0e6e0] bg-white p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#11221a]">Privacy Policy</h2>
            <p className="text-sm leading-relaxed text-[#52655b]">
              Eco Cycle stores only the contact, address, and pickup details needed to coordinate
              collections and billing. Account credentials are secured by Better Auth, and payment
              details are processed directly through Stripe.
            </p>
          </div>
          <div id="terms" className="scroll-mt-24 rounded-2xl border border-[#e0e6e0] bg-white p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#11221a]">Terms of Service</h2>
            <p className="text-sm leading-relaxed text-[#52655b]">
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
