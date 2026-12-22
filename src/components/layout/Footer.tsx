"use client";

import { Leaf, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { useActiveCategories } from "@/lib/use-active-categories";

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function InstagramLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function Footer() {
  const { categories } = useActiveCategories();
  const visibleCategories = categories.slice(0, 5);

  return (
    <footer className="border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 lg:px-8 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Leaf className="size-4" strokeWidth={1.75} />
              </span>
              <span className="text-base font-semibold">Eco Cycle</span>
            </Link>
            <p className="max-w-[32ch] text-sm leading-relaxed text-muted-foreground">
              Waste collection and recycling coordination connecting households, field operators,
              and verified recycling centers.
            </p>
            <div className="flex items-center gap-1 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on X"
                className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XLogo className="size-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on LinkedIn"
                className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LinkedInLogo className="size-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on Instagram"
                className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <InstagramLogo className="size-4" />
              </a>
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Quick links</h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="transition-colors hover:text-foreground">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/services" className="transition-colors hover:text-foreground">
                  Our services
                </Link>
              </li>
              <li>
                <Link href="/waste-categories" className="transition-colors hover:text-foreground">
                  Waste categories
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-foreground">
                  About
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-foreground">
                  Log in
                </Link>
              </li>
            </ul>
          </div>

          <div className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Waste categories</h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {visibleCategories.length > 0 ? (
                visibleCategories.map((category) => (
                  <li key={category._id}>
                    <Link
                      href={`/waste-categories?category=${encodeURIComponent(category._id)}`}
                      className="transition-colors hover:text-foreground"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/waste-categories" className="transition-colors hover:text-foreground">
                    Browse all categories
                  </Link>
                </li>
              )}
              {categories.length > 5 ? (
                <li>
                  <Link
                    href="/waste-categories"
                    className="font-medium text-primary transition-colors hover:text-primary/90"
                  >
                    View all categories
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Contact</h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <a
                  href="mailto:support@ecocycle.app"
                  className="break-all transition-colors hover:text-foreground"
                >
                  support@ecocycle.app
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <a
                  href="tel:+8801700000000"
                  className="tabular-nums transition-colors hover:text-foreground"
                >
                  +880 1700-000000
                </a>
              </li>
            </ul>
            <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
              Pickup support runs Saturday to Thursday, 8:00 AM – 6:00 PM.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-nums">
            &copy; {new Date().getFullYear()} Eco Cycle. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/about#privacy"
              className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
            >
              Privacy policy
            </Link>
            <Link
              href="/about#terms"
              className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
            >
              Terms of service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
