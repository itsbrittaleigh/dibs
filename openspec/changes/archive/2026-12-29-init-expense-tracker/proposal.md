# Proposal

## Why

We need a personal, browser-based expense tracker (`dibs`) that lets a user securely log and manage their expenses across desktop and mobile devices from any modern browser. Starting with a clean, authenticated Supabase-backed foundation ensures user data is isolated from day one while keeping the frontend fast and easy to extend.

## What Changes

- Initialize a Vite + React + TypeScript client-side SPA with Tailwind CSS and `shadcn/ui` components.
- Add a responsive, mobile-first application shell with protected routing for authenticated views.
- Integrate Supabase Auth supporting email/password sign-up/sign-in and Google OAuth, with session persistence and sign-out.
- Initialize versioned Supabase SQL migrations (`supabase/migrations/`) defining `categories` and `expenses` tables (single currency stored as integer `amount_cents`) with strict per-user Row-Level Security (`auth.uid() = user_id`).
- Implement minimal expense CRUD (list, add, edit, delete expenses and select/manage categories) to verify end-to-end persistence.

## Capabilities

### New Capabilities
- `user-auth`: Email/password and Google OAuth authentication, session lifecycle, protected route gating, and per-user Supabase RLS enforcement.
- `expense-tracking`: Core `categories` and `expenses` schema (integer `amount_cents`, single currency) and end-to-end expense CRUD operations.
- `responsive-shell`: Mobile-first responsive layout, navigation, and accessible UI primitives across mobile and desktop viewports.

### Modified Capabilities
<!-- None: greenfield project with no existing specs. -->

## Impact

- **Frontend:** New Vite + React + TypeScript project (`package.json`, `vite.config.ts`, `tsconfig.json`, `src/`), Tailwind CSS, `shadcn/ui`, `react-router-dom`, and `@supabase/supabase-js`.
- **Database & Auth:** New `supabase/` CLI configuration and initial SQL migration(s) for `categories`, `expenses`, and RLS policies; `.env.example` for `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **External Dependencies:** Requires a hosted Supabase project configured with Email/Password and Google OAuth providers.
