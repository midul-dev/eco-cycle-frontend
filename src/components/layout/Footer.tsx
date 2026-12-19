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
      strokeWidth="2"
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
    <footer className="border-t border-[#1e352a] bg-[#0e1f17] text-[#dce7df]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 font-semibold text-white">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Leaf className="size-4" />
              </span>
              <span className="text-[17px]">Eco Cycle</span>
            </Link>
            <p className="text-sm leading-relaxed text-[#a7bbb0]">
              Smart waste collection and recycling coordination connecting households, field
              operators, and verified recycling centers.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on X"
                className="flex size-9 items-center justify-center rounded-lg border border-[#244032] text-[#b9cdc2] transition-colors hover:border-emerald-500 hover:text-white"
              >
                <XLogo className="size-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on LinkedIn"
                className="flex size-9 items-center justify-center rounded-lg border border-[#244032] text-[#b9cdc2] transition-colors hover:border-emerald-500 hover:text-white"
              >
                <LinkedInLogo className="size-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eco Cycle on Instagram"
                className="flex size-9 items-center justify-center rounded-lg border border-[#244032] text-[#b9cdc2] transition-colors hover:border-emerald-500 hover:text-white"
              >
                <InstagramLogo className="size-4" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Quick Links</h3>
            <ul className="space-y-2 text-sm text-[#a7bbb0]">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/waste-categories" className="hover:text-white transition-colors">
                  Waste Categories
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Waste Categories</h3>
            <ul className="space-y-2 text-sm text-[#a7bbb0]">
              {visibleCategories.length > 0 ? (
                visibleCategories.map((category) => (
                  <li key={category._id}>
                    <Link
                      href={`/waste-categories?category=${encodeURIComponent(category._id)}`}
                      className="hover:text-white transition-colors"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/waste-categories" className="hover:text-white transition-colors">
                    Browse all categories
                  </Link>
                </li>
              )}
              {categories.length > 5 ? (
                <li>
                  <Link
                    href="/waste-categories"
                    className="text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    View all categories
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Contact</h3>
            <ul className="space-y-2.5 text-sm text-[#a7bbb0]">
              <li className="flex items-center gap-2.5">
                <Mail className="size-4 shrink-0 text-emerald-400" />
                <a
                  href="mailto:support@ecocycle.app"
                  className="hover:text-white transition-colors break-all"
                >
                  support@ecocycle.app
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="size-4 shrink-0 text-emerald-400" />
                <a href="tel:+8801700000000" className="hover:text-white transition-colors">
                  +880 1700-000000
                </a>
              </li>
            </ul>
            <p className="text-xs leading-relaxed text-[#7c9789] pt-1">
              Pickup support runs Saturday to Thursday, 8:00 AM – 6:00 PM.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#1e352a] pt-6 text-xs text-[#8ea69a] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Eco Cycle. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/about#privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/about#terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
