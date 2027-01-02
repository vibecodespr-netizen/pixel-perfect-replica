# DEW OPTICALS

**Clarity in Every Detail** — independent, production-ready TanStack Start storefront
and back office for DEW OPTICALS, backed by the owner's Supabase project.

No external app-builder runtime, auth proxy, Cloud API, or AI gateway is used.

## Stack
- TanStack Start + React 19 + Vite 8 + Nitro (auto-detects Vercel on deploy)
- Supabase Auth (email one-time code + Google OAuth) and PostgreSQL with RLS
- Tailwind CSS v4, Plus Jakarta Sans, Zod validation, Vitest

## Local development
```sh
npm install
cp .env.example .env   # fill in your Supabase keys
npm run dev
```

Verification:
```sh
npx tsc --noEmit
npm test
npm run build
```

## Supabase setup
1. Use the owner's Supabase project (`uahrjoafmwnrrjhrbfkt`).
2. Apply `drizzle/migrations/*.sql` in order (or with `DATABASE_URL` set:
   `npx drizzle-kit migrate`). The migrations create the schema, RLS policies,
   roles, sample catalogue and settings.
3. In Supabase **Authentication → Providers**, enable **Email** (OTP / magic link)
   and **Google** (with the Google OAuth client IDs and secrets, and redirect URL
   `https://<your-domain>/auth/v1/callback`).
4. In Supabase **Authentication → URL Configuration**, set the Site URL and
   Redirect URLs for your production and local origins.
5. Set `dewopticals@gmail.com` as an `admin` in `user_roles` (the first admin
   can also be granted via an `invitations` row before signing in).
6. Configure Supabase Storage bucket for prescription uploads / admin media if
   used, with policies matching the server-side access checks.

## Owner-editable content
Admin → Products, Inventory, Branches, Settings, Blog, Orders, Appointments,
Customers, Staff, Audit. Example catalogue items, prices and sample blog posts
are labelled as samples and can be removed with one click in Admin.

Branch addresses, opening hours and delivery fees are intentionally empty until
the owner enters them in Admin → Branches / Settings; checkout uses
pay-on-pickup or pay-on-delivery.

## M-Pesa Daraja
The Daraja integration is implemented in `src/lib/mpesa.server.ts` and stays
disabled until valid Safaricom credentials (`MPESA_*`) are configured. Orders
fall back to pay-on-pickup / pay-on-delivery without inventing payments.

## Deployment on Vercel
1. Import this repository in Vercel (framework: Vite / TanStack Start).
2. Build command `npm run build`; Nitro detects `VERCEL` and emits the server
   function and static assets automatically.
3. Configure all **server-only** variables from `.env.example` in Vercel
   Project Settings → Environment Variables. Never expose the service-role key.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the browser
   bundle; they are public keys.

## Contacts
Phone/WhatsApp `254796409585` · `dewopticals@gmail.com` ·
[Facebook](https://www.facebook.com/profile.php?id=61598309064204) ·
[YouTube](https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo) ·
[TikTok](https://www.tiktok.com/@dewopticals?is_from_webapp=1&sender_device=pc)
