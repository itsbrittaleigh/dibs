# Tasks

## 1. Project Scaffolding & Tooling

- [x] 1.1 Initialize Vite + React + TypeScript app (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`) and verify `npm run build` succeeds.
- [x] 1.2 Configure Tailwind CSS and `shadcn/ui` (`components.json`, `src/index.css`, `src/lib/utils.ts`, core UI primitives like `Button`, `Input`, `Label`, `Card`, `Dialog`/`Sheet`, `Select`) and verify a sample component renders without style or type errors.
- [x] 1.3 Install `@supabase/supabase-js` and `react-router-dom`, add `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), and configure Vitest + React Testing Library for component and utility tests (`npm test`).

## 2. Supabase Schema & RLS Migrations

- [x] 2.1 Initialize `supabase/` CLI configuration (`supabase/config.toml`) and create initial migration `supabase/migrations/0001_init_expenses.sql` defining `categories` and `expenses` tables (with `amount_cents INTEGER CHECK (amount_cents > 0)`, `user_id` default `auth.uid()`, unique `(user_id, lower(name))` on categories, and `updated_at` trigger) and verify SQL syntax via `supabase db lint` or local dry-run.
- [x] 2.2 Add strict per-user RLS policies (`SELECT`, `INSERT`, `UPDATE`, `DELETE` using `auth.uid() = user_id`) for `categories` and `expenses` in the migration, plus TypeScript database types (`src/types/database.ts`), and verify `tsc --noEmit` passes.
- [x] 2.3 Document hosted Supabase setup, migration push (`supabase link` / `supabase db push`), Google OAuth provider & redirect URL setup, and optional sign-up lockdown in `README.md`.

## 3. Authentication & Protected Routing

- [x] 3.1 Implement Supabase client singleton (`src/lib/supabase.ts`) with PKCE OAuth config and `AuthProvider` context (`src/contexts/AuthContext.tsx`) subscribing to `onAuthStateChange` and exposing `signInWithEmail`, `signUpWithEmail`, `signInWithGoogle`, and `signOut`; verify with unit tests mocking the Supabase auth client.
- [x] 3.2 Build `<ProtectedRoute>` and `<PublicOnlyRoute>` route guards and wire `/login`, `/signup`, `/auth/callback`, and `/` routes in `src/App.tsx`; verify unauthenticated redirects and authenticated redirects with React Testing Library tests.
- [x] 3.3 Build responsive Email/Password and "Continue with Google" auth views (`src/pages/LoginPage.tsx`, `src/pages/SignupPage.tsx`) with loading states and error feedback; verify form validation and submission states via tests.

## 4. Responsive App Shell & Expense CRUD

- [x] 4.1 Build responsive application shell (`src/components/AppShell.tsx`) adapting between mobile and desktop viewports with navigation and sign-out action; verify layout renders cleanly without horizontal overflow and passes component tests.
- [x] 4.2 Implement currency formatting/parsing utilities (`src/lib/currency.ts`, e.g., `$12.50` <-> `1250` cents) and unit tests covering valid decimals, rounding/invalid input rejection, and edge cases.
- [x] 4.3 Implement Supabase data hooks/services for `categories` and `expenses` (`src/lib/expenses.ts`, `src/lib/categories.ts`) supporting list, create, update, and delete; verify with unit tests.
- [x] 4.4 Build expense workspace UI (`src/pages/ExpensesPage.tsx`, expense form dialog/sheet, category selector/inline creation, expense list with empty state, edit and delete actions) and verify end-to-end UI flows with component tests.

## 5. Final Verification

- [x] 5.1 Run full `npm run build`, `npm run lint` (if configured), `tsc --noEmit`, and `npm test`, and verify all checks pass cleanly.
