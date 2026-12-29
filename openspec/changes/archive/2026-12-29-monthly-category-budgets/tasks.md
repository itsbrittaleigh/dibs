# Tasks

## 1. Database Schema & Types

- [x] 1.1 Add `supabase/migrations/0003_category_budgets.sql` creating `public.category_budgets` and `public.category_budget_items` with RLS policies, `effective_month` `YYYY-MM` check constraint, and `updated_at` trigger; verify migration SQL syntax and constraints match `0001_init_expenses.sql` and `0002_buckets_and_income.sql`.
- [x] 1.2 Update `src/types/database.ts` with `category_budgets` and `category_budget_items` table definitions and exported row types (`CategoryBudget`, `CategoryBudgetItem`); verify `npm run build` type-checks cleanly.

## 2. Currency, Snapshot Resolution & Comparison Logic

- [x] 2.1 Add `parseNonNegativeAmountToCents` in `src/lib/currency.ts` (accepting `$0`, `0`, `0.00`, and positive amounts, rejecting negatives/invalid input) and verify with unit tests in `src/lib/currency.test.ts` (or existing unit test suite).
- [x] 2.2 Add `formatMonthKey`, `resolveActiveBudget`, and `computeCategoryBudgetComparison` in `src/lib/budget.ts` (handling timeline fallback, category net spend = expenses minus category-tagged income, `$0` default for newly added categories, and `Total Budgeted` vs. `Total Net Spend`); verify with unit tests covering historical snapshots, pre-budget months, reimbursements, and new categories.
- [x] 2.3 Create `src/lib/categoryBudgets.ts` with `listCategoryBudgets`, `saveCategoryBudgetSnapshot`, and `deleteCategoryBudgetSnapshot` against Supabase; verify unit tests mock Supabase queries and cover upsert and delete behavior.

## 3. Settings Page Budget Editor (`/settings`)

- [x] 3.1 Add the Category Budgets section to `src/pages/SettingsPage.tsx` with an effective-month (`YYYY-MM`) selector, per-category dollar limit inputs prefilled from the active budget for the chosen month, save/update action with validation, and a Saved Budget Versions list supporting load and delete.
- [x] 3.2 Add component tests in `src/pages/SettingsPage.test.tsx` verifying prefill from active snapshots, saving a new effective-month snapshot, validation errors on invalid amounts, and deleting a saved snapshot.

## 4. Monthly Comparison View (`/`)

- [x] 4.1 Add the optional, toggleable Category Budget comparison section to `src/pages/ExpensesPage.tsx` that fetches budget snapshots, resolves the active snapshot for the selected `monthKey`, displays `Total Net Spend` vs. `Total Budgeted` and per-category net spend vs. limit (hiding `$0` budget / `$0` spend rows while surfacing `$0`-budgeted categories with spend), and hides the active comparison when no snapshot applies to the month.
- [x] 4.2 Add component tests in `src/pages/ExpensesPage.test.tsx` verifying historical snapshot isolation across months, toggle expand/collapse, reimbursement net-spend math, `$0`-budget filtering, and pre-budget month handling.

## 5. End-to-End Verification

- [x] 5.1 Run `npm test` and `npm run build` and verify all tests pass and the production bundle builds with zero TypeScript errors.
