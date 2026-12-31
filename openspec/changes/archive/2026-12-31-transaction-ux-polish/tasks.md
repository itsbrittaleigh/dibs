# Tasks

## 1. Filter, Sort, and Date Helpers (`src/lib/budget.ts`)

- [x] 1.1 Extend `TransactionFilterState` with `search: string` (default `''`), update `hasActiveTransactionFilters` and `filterTransactions` to perform case-insensitive note matching, and verify with unit tests in `src/lib/budget.test.ts` (`npm test -- src/lib/budget.test.ts`).
- [x] 1.2 Extend `TransactionSortField` with `'amount'` and update `sortTransactions` to sort by `amount_cents` with recent-date tie-breaking, and verify with unit tests in `src/lib/budget.test.ts` (`npm test -- src/lib/budget.test.ts`).
- [x] 1.3 Add `formatShortDate(isoDate: string): string` in `src/lib/budget.ts` (parsing `YYYY-MM-DD` as local date so there is no UTC timezone shift) and verify with unit tests in `src/lib/budget.test.ts` (`npm test -- src/lib/budget.test.ts`).

## 2. Transaction Entry Dialog Ergonomics (`src/pages/ExpensesPage.tsx`)

- [x] 2.1 Auto-focus the Amount input when opening the Add/Edit transaction dialog and default the Date input to today for the current month or `monthRange.startDate` for past/future months; verify with component tests in `src/pages/ExpensesPage.test.tsx`.
- [x] 2.2 Collapse the inline new-category input behind a `+ New category` toggle that selects the created category and collapses on success; update and add component tests in `src/pages/ExpensesPage.test.tsx`.
- [x] 2.3 Add a `Save & add another` button when creating a transaction that saves, resets amount and note, keeps the modal open, and re-focuses Amount; verify with component tests in `src/pages/ExpensesPage.test.tsx`.

## 3. Transaction List, Filtering, Sorting & Delete Safety (`src/pages/ExpensesPage.tsx`)

- [x] 3.1 Add a note search input to the Transactions card header, add `Amount` to the Sort by selector, and render `formatShortDate(expense.occurred_on)` on each transaction row; verify with component tests in `src/pages/ExpensesPage.test.tsx`.
- [x] 3.2 Render removable active filter chips above the transaction list whenever any filter (search, type, category, bucket, or date range) is active, and verify clicking a chip clears only that filter in `src/pages/ExpensesPage.test.tsx`.
- [x] 3.3 Replace immediate deletion with a delete confirmation `Dialog` (`Cancel` / `Delete`) showing transaction context, and update/add delete confirmation and cancellation tests in `src/pages/ExpensesPage.test.tsx`.

## 4. Verification

- [x] 4.1 Run the full test suite and production build (`npm test && npm run build`) and verify all tests pass with zero TypeScript or build errors.
