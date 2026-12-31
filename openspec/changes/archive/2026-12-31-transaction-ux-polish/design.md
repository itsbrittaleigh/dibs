# Design

## Context

`ExpensesPage.tsx` currently handles transaction CRUD, monthly benchmarks, category budget comparison, and client-side filtering/sorting, with filter and sort pure functions in `src/lib/budget.ts`. All data is loaded per month via `listExpenses(monthRange)`. See `proposal.md` for motivation and scope.

## Goals / Non-Goals

**Goals:**
- Reduce accidental deletions via an explicit confirmation dialog.
- Streamline single and batch transaction entry (auto-focus, smart default date, collapsible inline category creation, `Save & add another`).
- Improve transaction list scanning and discovery (note search, amount sorting, active filter chips, friendly date formatting).

**Non-Goals:**
- Server-side search/pagination (monthly lists remain loaded client-side).
- Undo-toast infrastructure (explicit confirmation dialog was chosen for delete safety).
- Dashboard cross-filtering from bucket/category cards or Settings page UX changes.

## Decisions

1. **Delete confirmation via Radix `Dialog`**
   - Reuse the existing `Dialog` component (`src/components/ui/dialog.tsx`) with `deletingExpense: Expense | null` state in `ExpensesPage.tsx`, rather than adding a new `AlertDialog` primitive or `window.confirm()`.
   - Keeps bundle size unchanged and matches existing modal styling and accessibility.

2. **Smart default date for viewed month**
   - In `openAddDialog()`, compare `monthKey` with `getCurrentMonthKey()`. If they match, default `occurredOn` to `todayIsoDate()`. Otherwise, default to `monthRange.startDate` (`YYYY-MM-01`).
   - Alternative considered: defaulting to the last day of a past month. `startDate` (`YYYY-MM-01`) is predictable, always valid, and guarantees the new transaction lands in the viewed month.

3. **Collapsible inline category creation**
   - Gate the inline `New category name...` input behind a `showNewCategory` boolean state toggled by a `+ New category` button next to the Category label/select.
   - Creating a category selects it and collapses `showNewCategory` back to `false`.

4. **`Save & add another` flow**
   - Add a secondary submit button (`Save & add another`) in the Add transaction dialog footer (hidden when editing an existing transaction).
   - Shared save handler accepts a `keepOpen` flag: when `true`, it clears `amountInput` and `note`, preserves `txType`, `occurredOn`, `txBucket`, and `categoryId`, and re-focuses the Amount input.
   - Preserving `txType`, `occurredOn`, `txBucket`, and `categoryId` speeds up batch entry of similar receipts (e.g., multiple grocery or dining receipts).

5. **Client-side note search & amount sort in `src/lib/budget.ts`**
   - Extend `TransactionFilterState` with `search: string` (default `''`). `filterTransactions` trims and lowercases `search` and matches against `tx.note.toLowerCase().includes(q)`.
   - Extend `TransactionSortField` with `'amount'`. `sortTransactions` compares `a.amount_cents - b.amount_cents` multiplied by direction, breaking ties with `compareRecentDateDesc(a, b)`.
   - Keeping both in `budget.ts` preserves pure unit testability in `budget.test.ts`.

6. **Active filter chips**
   - Render a compact flex-wrap row of removable chip buttons above the transaction list whenever `hasActiveTransactionFilters(filters)` is true (one chip for search query, one per selected type/category/bucket, and one for date range if `dateFrom` or `dateTo` is set).

7. **Friendly date formatting**
   - Add a `formatShortDate(isoDate: string): string` helper in `src/lib/budget.ts` using `Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })` parsed as local `new Date(year, month - 1, day)` to avoid UTC timezone off-by-one shifts.

## Risks / Trade-offs

- **Timezone off-by-one on `YYYY-MM-DD` formatting** → Parse `YYYY-MM-DD` manually into `(year, month - 1, day)` instead of `new Date(isoDate)` (which parses as UTC midnight and shifts back a day in negative UTC offsets).
- **Existing tests in `ExpensesPage.test.tsx`** → Tests that click the delete button directly will now need to confirm in the delete dialog, and tests using inline category creation will need to click `+ New category` first. Updating those tests is part of `tasks.md`.
