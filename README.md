# dibs

A personal, browser-based expense tracker built with Vite, React, TypeScript, Tailwind CSS, `shadcn/ui`, and Supabase.

## Prerequisites

- Node.js 20+ and npm
- A hosted [Supabase](https://supabase.com/) project
- [Supabase CLI](https://supabase.com/docs/guides/cli) (`npx supabase ...` or global install)

## 1. Environment Setup

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

```bash
cp .env.example .env.local
```

Required variables:
- `VITE_SUPABASE_URL` — Your Supabase Project URL (`https://<project-ref>.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` — Your Supabase public `anon` key

## 2. Database & RLS Migrations

Link this repository to your hosted Supabase project and push the initial migration (`supabase/migrations/0001_init_expenses.sql`):

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

This creates the `categories` and `expenses` tables (with `amount_cents` stored as positive integers) and enables strict per-user Row-Level Security (`auth.uid() = user_id`).

## 3. Authentication Setup (Email/Password & Google OAuth)

In your Supabase Dashboard (**Authentication -> Providers**):

1. **Email:** Ensure Email provider is enabled.
2. **Google:** Enable the Google provider and configure your Google Cloud OAuth Client ID and Client Secret.
3. **Redirect URLs:** Under **Authentication -> URL Configuration**, add your local and production callback URLs:
   - `http://localhost:5173/auth/callback`
   - `https://<your-production-domain>/auth/callback`
4. **Optional Personal Lockdown:** Once you have created your own account, you can disable new sign-ups under **Authentication -> Providers -> Email / Settings** ("Allow new users to sign up" -> off) to lock the instance to existing accounts.

## 4. Development & Verification

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit & component tests
npm run build    # Type-check and build production bundle
```
