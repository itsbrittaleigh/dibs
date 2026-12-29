# Proposal

## Why

Users can currently track monthly spending against global percentage-based bucket benchmarks (`Needs`, `Fun`, `Future you`), but cannot set or compare concrete monthly dollar budgets per category (e.g., `$200/month` for Entertainment, `$500/month` for Groceries). Because spending plans evolve over time as needs or income change, budget changes must be captured as effective-dated snapshots so historical months are evaluated against the budget that was active at the time rather than being retroactively penalized by newer limits.

## What Changes

- Introduce **versioned category budget snapshots** keyed by an effective month (`YYYY-MM`), where each snapshot defines a monthly dollar limit (in cents, defaulting to `$0.00`) for every category and carries forward to subsequent months until superseded by a newer snapshot.
- Add **budget configuration on `/settings`** allowing users to choose an effective month, set/update per-category limits (prefilled from the active budget for that month), and view or delete saved budget snapshots.
- Add an **optional, toggleable Category Budget comparison section on `/`** (`ExpensesPage`) for the selected calendar month, comparing each category's monthly net spend (`expenses - category-tagged income`) against that month's active snapshot limit, plus `Total Net Spend` vs. `Total Budgeted`.

## Capabilities

### New Capabilities
- `category-budgeting`: Effective-dated monthly category budget snapshots, per-user configuration on `/settings`, and optional monthly net-spend-vs-budget comparison on `/`.

### Modified Capabilities
<!-- No existing capability requirements are changing; bucket-budgeting and expense-tracking remain independent. -->

## Impact

- **Database / Supabase**: New migration adding `category_budgets` (header per `(user_id, effective_month)`) and `category_budget_items` (per-category `limit_cents`), with RLS policies matching existing tables.
- **Types & Data Access**: `src/types/database.ts` and new `src/lib/categoryBudgets.ts` (plus pure calculation/resolution helpers in `src/lib/budget.ts` or `src/lib/categoryBudgets.ts`).
- **UI**: `src/pages/SettingsPage.tsx` (budget editor + saved versions list) and `src/pages/ExpensesPage.tsx` (collapsible/toggleable category budget comparison section).
- **Tests**: Unit and component tests covering snapshot resolution, net-spend calculations, `/settings` budget CRUD, and `/` comparison rendering.
