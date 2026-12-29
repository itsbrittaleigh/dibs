# Design

## Context

`dibs` is a greenfield repository with OpenSpec initialized (`spec-driven` schema) and no application code yet. See `proposal.md` for motivation and capability boundaries, and `specs/*/spec.md` for behavioral requirements.

## Goals / Non-Goals

**Goals:**
- Establish a clean, maintainable TypeScript + React SPA architecture ready for incremental feature work.
- Enforce per-user data isolation at the Postgres layer via Supabase Row-Level Security (RLS).
- Provide a responsive, mobile-first UI shell that works cleanly across mobile and desktop browsers.
- Keep database schema and RLS policies version-controlled in `supabase/migrations/`.

**Non-Goals:**
- Server-side rendering (SSR) or a custom backend API server.
- Multi-currency conversion, budgeting, recurring expenses, or analytics charts (deferred to future changes).
- Hardcoded email allowlists or custom auth proxies.

## Decisions

### 1. Client-Side SPA with Vite + React + TypeScript
- **Choice:** Use Vite + React + TypeScript (`react-router-dom` for client routing) rather than Next.js App Router or React Router framework mode.
- **Rationale:** Supabase Auth and PostgREST/Postgres RLS are designed to be called directly from the browser using the public anon key and user JWT. Avoiding a Node/SSR server simplifies hosting (static CDN deploy), eliminates hydration/cookie-sync boilerplate, and keeps the base architecture minimal.
- **Reversibility:** Moderate; if SSR or server-only secrets become necessary later, Vite can be paired with Supabase Edge Functions without rewriting the React components.

### 2. Supabase Auth with Email/Password and Google OAuth (PKCE)
- **Choice:** Use `@supabase/supabase-js` with standard browser session persistence (`persistSession: true`, `autoRefreshToken: true`, `flowType: 'pkce'`). Wrap the app in an `AuthProvider` context that subscribes to `supabase.auth.onAuthStateChange`.
- **Rationale:** PKCE is the recommended OAuth flow for SPAs and avoids exposing tokens in URL fragments. Centralizing auth state in a React context enables clean `<ProtectedRoute>` and `<PublicOnlyRoute>` wrappers.
- **Alternatives Considered:** Third-party auth libraries (e.g., Auth0, Clerk) — rejected to keep auth and RLS unified in Supabase.

### 3. Open Sign-Up with Strict Per-User RLS
- **Choice:** Allow standard Supabase Auth sign-up and enforce strict per-user RLS policies (`auth.uid() = user_id`) on `categories` and `expenses`.
- **Rationale:** Avoids maintaining custom Auth hooks or email allowlists in SQL during initialization while guaranteeing data isolation. For single-owner personal use, new sign-ups can be disabled in the hosted Supabase Auth dashboard once the owner account exists.

### 4. Versioned Schema via Supabase CLI (`supabase/migrations/`)
- **Choice:** Initialize a `supabase/` directory with `config.toml` and timestamped SQL migrations (`supabase/migrations/`), rather than pasting ad-hoc SQL into the dashboard.
- **Rationale:** Keeps table definitions, indexes, constraints, and RLS policies in Git, reproducible across hosted and optional local Docker environments, and supports `supabase gen types typescript` for end-to-end type safety.

### 5. Database Schema: `categories` and `expenses`
- **Choice:**
  - `categories`: `id` (`uuid`, PK), `user_id` (`uuid`, FK -> `auth.users.id`, default `auth.uid()`), `name` (`text`, non-empty), `created_at` (`timestamptz`), unique constraint on `(user_id, lower(name))`.
  - `expenses`: `id` (`uuid`, PK), `user_id` (`uuid`, FK -> `auth.users.id`, default `auth.uid()`), `category_id` (`uuid`, nullable FK -> `categories.id` `ON DELETE SET NULL`), `amount_cents` (`integer` with `CHECK (amount_cents > 0)`), `occurred_on` (`date`, default `current_date`), `note` (`text`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`).
- **Rationale:** Storing `amount_cents` as a positive integer eliminates floating-point rounding errors. Defaulting `user_id` to `auth.uid()` plus RLS `WITH CHECK (auth.uid() = user_id)` prevents spoofing.

### 6. Responsive UI with Tailwind CSS + `shadcn/ui`
- **Choice:** Tailwind CSS v4 (or v3 per `shadcn/ui` Vite template) + `shadcn/ui` primitives (Button, Input, Label, Card, Dialog/Sheet, Select, Toast/Sonner).
- **Rationale:** Mobile-first utility classes and accessible Radix primitives provide consistent behavior across mobile and desktop browsers without heavy runtime CSS-in-JS overhead.

## Risks / Trade-offs

- **Google OAuth redirect URL mismatch** -> Document required local (`http://localhost:5173/auth/callback` or `/`) and production redirect URLs in `.env.example` / `README.md` so Supabase Auth and Google Cloud Console stay aligned.
- **Open sign-up on a personal instance** -> Document the one-click "Disable new sign-ups" toggle in Supabase Auth settings for locking down the instance after initial account creation.
- **Client-side only validation** -> Enforce `CHECK` constraints, `NOT NULL`, unique indexes, and RLS in Postgres so invalid or unauthorized writes are rejected even if client validation is bypassed.

## Migration / Setup Plan

1. Link the local repo to the hosted Supabase project (`supabase link --project-ref <ref>`).
2. Push the initial migration (`supabase db push`) to create `categories`, `expenses`, indexes, and RLS policies.
3. Configure `.env.local` from `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Enable Email and Google providers in the Supabase Auth dashboard and add the app's URL(s) to Redirect URLs.
