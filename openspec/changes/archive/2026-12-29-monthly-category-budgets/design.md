# Design

## Context

See `proposal.md` for motivation and `specs/category-budgeting/spec.md` for behavioral requirements. Currently, `dibs` stores per-user global bucket allocations in `public.bucket_allocations` (single row per user) and transactions in `public.expenses` with `category_id` and `type` (`'expense' | 'income'`). Settings live at `/settings` (`src/pages/SettingsPage.tsx`) and monthly views live at `/` (`src/pages/ExpensesPage.tsx`).

## Goals / Non-Goals

**Goals:**
- Model effective-dated category budget snapshots cleanly in Supabase with RLS, integer-cent storage, and lexicographically sortable `YYYY-MM` keys.
- Provide pure, unit-testable functions for resolving the active snapshot for any `MonthKey` and computing per-category net-spend comparisons.
- Integrate budget editing into `/settings` and optional monthly comparison into `/` without altering existing `bucket-budgeting` behavior.

**Non-Goals:**
- Automatic rollover of unspent category balances from one month to the next.
- Per-bucket category grouping or linking category budget totals to `Total Income` / `bucket_allocations`.
- Multi-currency support.

## Decisions

### 1. Relational snapshot schema (`category_budgets` + `category_budget_items`)
Store snapshots across two normalized tables:
- `public.category_budgets`:
  - `id uuid primary key default gen_random_uuid()`
  - `user_id uuid not null default auth.uid() references auth.users(id) on delete cascade`
  - `effective_month text not null check (effective_month ~ '^\d{4}-(0[1-9]|1[0-2])$')`
  - `created_at timestamptz`, `updated_at timestamptz`
  - `unique (user_id, effective_month)`
- `public.category_budget_items`:
  - `id uuid primary key default gen_random_uuid()`
  - `budget_id uuid not null references public.category_budgets(id) on delete cascade`
  - `category_id uuid not null references public.categories(id) on delete cascade`
  - `limit_cents integer not null default 0 check (limit_cents >= 0)`
  - `unique (budget_id, category_id)`

*Alternatives considered*: A single JSONB column `{ [category_id]: limit_cents }` on `category_budgets`. Rejected because foreign keys to `public.categories` keep referential integrity and match the relational style of `0001_init_expenses.sql` and `0002_buckets_and_income.sql`.

*Why `on delete cascade` on `category_id`*: `public.expenses` already uses `on delete restrict` on `category_id`, preventing deletion of categories with transactions. Using `on delete restrict` on `category_budget_items` would block deleting *any* unused category once a user has saved a budget snapshot (since every category gets a `$0` item). `on delete cascade` avoids locking unused categories.

### 2. `YYYY-MM` effective-month resolution
Represent `effective_month` as `'YYYY-MM'` (`formatMonthKey(key)`). Because `'YYYY-MM'` is zero-padded ISO year-month, standard string comparison (`effective_month <= targetMonth`) is exact. Resolving the active budget for month `M` selects the snapshot with the maximum `effective_month <= M`.

### 3. Saving and prefilling snapshots on `/settings`
- When the user selects an `effective_month` on `/settings`, the editor resolves the active budget for that month (either an exact snapshot for that month, or the latest prior snapshot, or all `$0.00` if none exists) and prefills every category's input.
- Saving upserts the `category_budgets` row on `(user_id, effective_month)` and upserts `category_budget_items` on `(budget_id, category_id)` for all current categories.
- A "Saved Budget Versions" list shows all `category_budgets` ordered by `effective_month desc`, with actions to load into the editor or delete a snapshot.

### 4. Category net-spend calculation and `/` UI
- Pure helper `computeCategoryBudgetComparison(transactions, categories, activeBudget)` computes per-category `expenseCents`, `reimbursementCents` (category-tagged `income`), `netCents = expenseCents - reimbursementCents`, `limitCents` (defaulting to `0` if a category was created after the snapshot), and `remainingCents = limitCents - netCents`.
- Overall `totalBudgetedCents` is the sum of `limitCents` across all categories; `totalNetSpendCents` is the sum of category `netCents`.
- On `ExpensesPage` (`/`), when `activeBudget` is non-null, render a collapsible **Category Budget** card/section (expanded or collapsed via local toggle state) below the bucket benchmarks. Filter out rows where `limitCents === 0 && netCents === 0` so unused `$0` categories don't clutter the view, while still showing any `$0`-budgeted category with non-zero spend.

## Risks / Trade-offs

- **Deleting an unused category that had a non-zero historical limit**: `on delete cascade` will remove that item from historical snapshots, slightly lowering that snapshot's `Total Budgeted`. → Acceptable trade-off vs. blocking deletion of unused categories; categories with actual transactions are already protected by `expenses_category_id_fkey` (`on delete restrict`).
- **Dollar input parsing for `$0.00`**: Existing `parseAmountToCents` in `src/lib/currency.ts` rejects `<= 0`. → Add a `parseNonNegativeAmountToCents` helper (or allow `0` via a separate function) so existing expense validation remains strictly `> 0`.
