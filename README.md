# Eco Cycle — Frontend Web App

Next.js (App Router) frontend for **Eco Cycle**, a Smart Waste Collection & Recycling Platform connecting households, field operators, recycling centers, and administrators.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (`base-nova`), Lucide icons, Framer Motion, Sonner toasts
- **Forms & Validation:** React Hook Form + Zod
- **Auth:** Better Auth (MongoDB adapter, Email/Password, Google OAuth, JWT plugin)
- **Charts:** Recharts

## Main Routes

### Public
- `/` — Landing page (split hero, live waste categories, benefits, 5-step workflow, awareness, highlights, FAQ)
- `/services` — Static overview of Eco Cycle services with sample pickup ledger, sorting reconciliation bar, and 5-stage pipeline visualization
- `/waste-categories` — Live category catalog with search, per-kg pricing, accepted item tags, and responsive details dialog
- `/about` — Mission, vision, environmental commitment, privacy policy, and terms
- `/login` & `/register` — Email/Password + Google OAuth with password visibility toggle, live password checklist, `?callbackUrl=` redirect (role-guarded), and toast feedback

### Customer (`/dashboard`)
- `/dashboard` — Live summary cards, status outcome breakdown, and estimated vs. final fee comparison charts
- `/dashboard/request-pickup` — 4-step pickup booking wizard (explicit review & submit) with optional Cloudinary waste image upload
- `/dashboard/requests` & `/dashboard/requests/[id]` — Search/filter/paginate requests, 7-step progress timeline, assigned operator details, cancel, pay now, and recycling summary
- `/dashboard/payments`, `/dashboard/payments/success`, `/dashboard/payments/cancel` — Server-verified Stripe Checkout results and payment history
- `/dashboard/profile` — Update name, phone, and Cloudinary profile photo

### Operator (`/operator`)
- `/operator/dashboard` — Live assigned workload, status breakdown, and waste category distribution charts
- `/operator/requests` & `/operator/requests/[id]` — Schedule pickups, weigh collected waste, upload proof photo
- `/operator/recycling` — Record recyclable vs. non-recyclable weights per center with live reconciliation bar and mark requests completed
- `/operator/profile` — Update name, phone, and Cloudinary profile photo

### Admin (`/admin`)
- `/admin/dashboard` — Two-tier KPI overview (9 live metrics) + 7 MongoDB aggregation charts
- `/admin/categories`, `/admin/areas`, `/admin/recycling-centers` — Full CRUD management with deactivate-if-used safeguards
- `/admin/operators` — Full operator CRUD with optional service area assignment, inline status toggle, delete unused accounts, and deactivate accounts with existing collection records
- `/admin/requests` — Search, filter, approve & assign operator (showing optional service area), reassign, reject, and view full recycling details
- `/admin/profile` — Update name, phone, and Cloudinary profile photo

### Utility & Shared Features
- `/unauthorized` (401), `/forbidden` (403), custom 404 (`not-found.tsx`), custom 500 (`error.tsx`)
- Fixed desktop sidebars + collapsible mobile drawers across Customer, Operator, and Admin shells with top-right avatar profile dropdown, `Back to home`, and `Help and AI chat`
- Global floating **Eco Assistant** chatbot widget powered by Gemini AI (`/api/v1/ai/chat`)
- Custom Eco Cycle brand favicon (`src/app/icon.svg` and `src/app/favicon.ico`)
- Responsive across `375px`, `768px`, `1024px`, and `1280px+` following `DESIGN.md`

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```

3. **Seed the initial Admin user (one-time):**
   Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run:
   ```bash
   npx tsx scripts/seed-admin.ts
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

   > If Turbopack ever shows a stale export error after switching branches or running `npm run build`, stop `dev`, run `Remove-Item -Recurse -Force .next` (PowerShell) or `rm -rf .next`, and start `npm run dev` again.

## Scripts

```bash
npm run dev       # Start Next.js dev server
npm run lint      # Run ESLint
npx tsc --noEmit  # Run TypeScript check
npm run build     # Create production build
npm start         # Start production server
```

## Production Deployment Checklist (Vercel)

1. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to your live frontend URL (no trailing slash).
2. Set `NEXT_PUBLIC_API_URL` to your live backend API URL ending with `/api/v1`.
3. Ensure `MONGODB_URI` points to the same MongoDB cluster (`eco-cycle` database) as the backend.
4. Set `BETTER_AUTH_SECRET` (a long random string) and rotate/re-sign in if changed so stale JWKS keys don't cause JWT verification failures.
5. Update `FRONTEND_URL` and `BETTER_AUTH_URL` on the backend to match the live frontend URL.
6. Add `https://<your-frontend-domain>/api/auth/callback/google` in Google Cloud Console OAuth redirect URIs (if using Google login).
7. Configure Stripe webhook on the backend pointing to `https://<your-backend-domain>/api/v1/payments/webhook`.
