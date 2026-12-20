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
- `/` — Landing page (hero, live waste categories, benefits, 5-step workflow, awareness, highlights, FAQ)
- `/services` — Pickup services derived dynamically from active waste categories
- `/waste-categories` — Live category catalog with search, rates, accepted examples, and details modal
- `/about` — Mission, vision, environmental commitment, privacy policy, and terms
- `/login` & `/register` — Email/Password + Google OAuth with role-based redirects

### Customer (`/dashboard`)
- `/dashboard` — Live overview analytics & recent requests
- `/dashboard/request-pickup` — 4-step pickup booking wizard with optional waste image upload
- `/dashboard/requests` & `/dashboard/requests/[id]` — Search/filter/paginate requests, progress timeline, cancel, pay now, recycling summary
- `/dashboard/payments`, `/dashboard/payments/success`, `/dashboard/payments/cancel` — Stripe checkout result verification & payment history
- `/dashboard/profile` — Update name, phone, and Cloudinary profile photo

### Operator (`/operator`)
- `/operator/dashboard` — Live assigned workload & category weight analytics
- `/operator/requests` & `/operator/requests/[id]` — Schedule pickups, weigh collected waste, upload proof photo
- `/operator/recycling` — Record recyclable vs non-recyclable weights per center and mark requests completed

### Admin (`/admin`)
- `/admin/dashboard` — 9 summary cards + MongoDB aggregation charts
- `/admin/categories`, `/admin/areas`, `/admin/recycling-centers`, `/admin/operators` — Full CRUD management
- `/admin/requests` — Search, filter, approve & assign operator, reassign, reject, and view recycling details

### Utility & Error Pages
- `/unauthorized` (401), `/forbidden` (403), custom 404 (`not-found.tsx`), custom 500 (`error.tsx`)
- Global floating **Eco Assistant** chatbot widget powered by Gemini AI (`/api/v1/ai/chat`)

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

## Scripts

```bash
npm run dev       # Start Next.js dev server
npm run lint      # Run ESLint
npx tsc --noEmit  # Run TypeScript check
npm run build     # Create production build
npm start         # Start production server
```

## Production Deployment Checklist

1. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to your live frontend URL (no trailing slash).
2. Set `NEXT_PUBLIC_API_URL` to your live backend API URL ending with `/api/v1`.
3. Update `FRONTEND_URL` and `BETTER_AUTH_URL` on the backend to match the live frontend URL.
4. Add `https://<your-frontend-domain>/api/auth/callback/google` in Google Cloud Console OAuth redirect URIs (if using Google login).
5. Configure Stripe webhook pointing to `https://<your-backend-domain>/api/v1/payments/webhook`.
