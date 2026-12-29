# Design

## Context

`dibs` is a React + TypeScript + Vite application backed by Supabase (Postgres + Auth + Row-Level Security). Currently, `supabase/migrations/0001_init_expenses.sql` defines `public.categories` (user-scoped, unique case-insensitive name per user) and `public.expenses` (user-scoped, `amount_cents > 0`, nullable `category_id` with `on delete set null`, `occurred_on`, `note`). `src/pages/ExpensesPage.tsx` fetches all expenses and categories on mount and renders a flat list with an add/edit dialog.

See `proposal.md` for motivation and `specs/` for behavioral requirements.

## Goals / Non-Goals

**Goals:**
- Extend the data model cleanly for `expense` and `income` transactions, the three immutable buckets (`needs`, `fun`, `future_you`), and per-user allocation targets.
- Enforce expense invariants (`bucket` and `category_id` required for `expense`; `categories` cannot be deleted while referenced) at both the database and UI layers.
- Seed the 20 default categories per user without re-seeding if a user later deletes categories.
- Provide pure, unit-tested monthly benchmark calculation and month-navigation utilities.

**Non-Goals:**
- Multi-currency support or currency conversion.
- Per-month historical allocation snapshots (allocations are global per user).
- Automatic category-to-bucket mapping or suggestions.
- Recurring transactions or bank imports.

## Decisions

### 1. Extend `public.expenses` rather than renaming or splitting tables
- **Decision**: Keep `public.expenses` and add `type text not null default 'expense' check (type in ('expense', 'income'))` and `bucket text null check (bucket in ('needs', 'fun', 'future_you'))`, plus a table constraint:
  `check (type = 'income' or (bucket is not null and category_id is not null))`.
- **Rationale**: Preserves existing RLS policies, indexes, and `updated_at` trigger without breaking table references. Both `expense` and `income` share the exact same fields (`amount_cents`, `occurred_on`, `category_id`, `bucket`, `note`), so a single table keeps monthly queries and CRUD simple.
- **Alternative considered**: Creating a separate `income` table or renaming `expenses` to `transactions`. Rejected because it duplicates RLS/CRUD and complicates monthly ordering/filtering.

### 2. Guarded category deletion via `ON DELETE RESTRICT`
- **Decision**: Replace `expenses_category_id_fkey` (`on delete set null`) with `on delete restrict`, and map Postgres foreign-key violation `23503` in `src/lib/categories.ts` to `"This category is used by existing transactions and cannot be deleted."`.
- **Rationale**: Guarantees database-level referential integrity for the requirement that expenses always have a valid category and cannot be orphaned.
- **Alternative considered**: Client-side pre-check only. Rejected because concurrent edits could still orphan an expense.

### 3. Per-user default category seeding via database trigger + backfill
- **Decision**: Define a Postgres helper `public.seed_default_categories(p_user_id uuid)` that inserts the 20 default categories (`on conflict do nothing`), invoke it from an `after insert on auth.users` trigger for new signups, and run it once in the migration for all existing `auth.users`.
- **Rationale**: Avoids race conditions on first login and avoids re-seeding if a user intentionally deletes all their categories.
- **Alternative considered**: Seeding from the client when `listCategories()` returns `[]`. Rejected because deleting all categories would trigger re-seeding.

### 4. Global per-user `public.bucket_allocations` table
- **Decision**: Add `public.bucket_allocations` with `user_id uuid primary key references auth.users(id) on delete cascade`, integer columns `needs_pct` (default `50`), `fun_pct` (default `30`), `future_you_pct` (default `20`), `check (needs_pct >= 0 and fun_pct >= 0 and future_you_pct >= 0)`, and `check (needs_pct + fun_pct + future_you_pct = 100)`, with user-scoped RLS policies. When no row exists, the client defaults to `50 / 30 / 20` and upserts on save.
- **Rationale**: Database `CHECK` constraints guarantee the sum-to-100 invariant; lazy row creation via upsert means no trigger failure can block signup.

### 5. Monthly query window & pure benchmark calculation
- **Decision**: Filter transactions by calendar month (`occurred_on >= YYYY-MM-01` and `occurred_on <= YYYY-MM-DD` end of month) in `listExpenses(month)` and compute benchmarks in a pure module `src/lib/budget.ts`:
  - `totalIncomeCents` = sum of `amount_cents` where `type === 'income'` and `bucket === null`
  - For each bucket `b` in `['needs', 'fun', 'future_you']`:
    - `netCents` = `sum(expense in b) - sum(income in b)`
  - `totalNetSpendCents` = sum of `netCents` across all 3 buckets
  - `incomeDeltaCents` = `totalIncomeCents - totalNetSpendCents` (green when `>= 0`, red when `< 0`)
  - For each bucket `b`: `actualPct` = `totalNetSpendCents > 0 ? (netCents / totalNetSpendCents) * 100 : null`
- **Rationale**: Keeping benchmark math in pure functions makes edge cases (reimbursements, zero income, negative net bucket totals) trivial to unit-test independently of Supabase.

## Risks / Trade-offs

- **[Existing `expenses` rows with `null` `category_id`]** -> Migration `0002_buckets_and_income.sql` MUST seed default categories for existing users first, backfill `category_id` to the user's `Miscellaneous` category where `category_id is null`, and backfill `bucket = 'needs'` before adding the `CHECK` constraint.
- **[Client-side Supabase mocking in tests]** -> Existing `data.test.ts` and `ExpensesPage.test.tsx` mock `supabase.from(...)`. Updating `listExpenses` to filter by month (`.gte(...)`, `.lte(...)`) requires updating those test mocks accordingly.

## Migration Plan

1. Apply `supabase/migrations/0002_buckets_and_income.sql`:
   - Seed 20 default categories for all existing users and install `auth.users` trigger for new users.
   - Backfill existing `expenses` rows (`category_id` -> `Miscellaneous`, `bucket` -> `'needs'`).
   - Add `type` and `bucket` columns, table `CHECK` constraint, and `ON DELETE RESTRICT` on `category_id`.
   - Create `public.bucket_allocations` with RLS policies.
2. Deploy updated frontend (`src/types/database.ts`, `src/lib/*`, `src/pages/ExpensesPage.tsx`).
