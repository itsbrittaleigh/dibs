# Tasks

## 1. Database Schema & Types

- [x] 1.1 Create `supabase/migrations/0002_buckets_and_income.sql` to add `type` (`'expense' | 'income'`) and `bucket` (`'needs' | 'fun' | 'future_you' | null`) to `public.expenses`, seed the 20 default categories for existing and new users via `seed_default_categories` + `auth.users` trigger, backfill existing rows, enforce `on delete restrict` on `expenses.category_id`, enforce expense bucket/category `CHECK` constraint, and create `public.bucket_allocations` with RLS policies; verify SQL syntax and constraints against `0001_init_expenses.sql`
- [x] 1.2 Update `src/types/database.ts` with `TransactionType`, `BucketId`, `BucketAllocation`, and updated `expenses` row/insert/update types; verify `npm run build` type-checks cleanly

## 2. Domain Logic & Data Services

- [x] 2.1 Create `src/lib/budget.ts` with immutable `BUCKETS` metadata (`needs`, `fun`, `future_you`), `DEFAULT_ALLOCATIONS` (50/30/20), `getMonthRange(year, month)` / month-navigation helpers, allocation sum-to-100 validation, and `computeMonthlyBenchmarks(transactions, allocations)` (unbucketed income total, bucket net total with reimbursement offset, percentage or `null` when income is 0); add unit tests in `src/lib/budget.test.ts` and verify with `npx vitest run src/lib/budget.test.ts`
- [x] 2.2 Update `src/lib/categories.ts` to add `deleteCategory(id)` mapping foreign-key error `23503` to a clear in-use message, create `src/lib/allocations.ts` (`getBucketAllocations`, `saveBucketAllocations`), and update `src/lib/expenses.ts` to support `type`, `bucket`, and optional month filtering (`listExpenses(monthRange?)`); update/add service unit tests in `src/lib/data.test.ts` and verify with `npx vitest run src/lib/data.test.ts`

## 3. Monthly Benchmark & Transaction UI

- [x] 3.1 Add monthly navigation header (defaulting to current calendar month with previous/next month buttons) and 50/30/20 benchmark summary cards (Total Income + `Needs`, `Fun`, `Future you` actual vs. target percentages and net dollar totals, showing `—` when income is `$0`) in `src/pages/ExpensesPage.tsx`; verify component tests pass
- [x] 3.2 Add user-customizable bucket allocation settings dialog (enforcing non-negative integers summing to `100%` and persisting via `saveBucketAllocations`) and category management (add and delete categories with in-use error feedback); verify component tests pass
- [x] 3.3 Update the add/edit transaction dialog and transaction list in `src/pages/ExpensesPage.tsx` to support `expense` vs. `income` type selection, independent `bucket` and `category` selectors (required for `expense`, optional for `income`, no auto-fill), and distinct income/expense badges; update `src/pages/ExpensesPage.test.tsx` to cover all new flows and verify with `npx vitest run src/pages/ExpensesPage.test.tsx`

## 4. End-to-End Verification

- [x] 4.1 Run full test suite (`npm test`) and production build (`npm run build`) and verify all tests and TypeScript/Vite build pass with zero errors
