# Design

## Context

`ExpensesPage` (`src/pages/ExpensesPage.tsx`) fetches the active month's transactions via `listExpenses(monthRange)` alongside `categories`, `allocations`, and `budgetSnapshots`, then renders monthly benchmarks, category budget comparisons, and the `Transactions` card. Currently, `ExpensesPage` calls `sortTransactionsByRecentDate` when loading/mutating `expenses` and renders `expenses` directly.

UI primitives in `src/components/ui/` already include `Button`, `Card`, `Input`, `Label`, `Select`, and `DropdownMenu` (backed by `@radix-ui/react-dropdown-menu`), though `dropdown-menu.tsx` does not yet export `DropdownMenuCheckboxItem`.

See `proposal.md` for motivation and scope.

## Goals / Non-Goals

**Goals:**
- Provide responsive, accessible multi-select filters for Category, Bucket, and Type, plus `From`/`To` date inputs inside the `Transactions` card.
- Provide a sort field selector (`Date`, `Category`, `Bucket`, `Type`) and ascending/descending direction toggle.
- Keep filtering and sorting pure, deterministic, and unit-testable outside React components.
- Ensure filter/sort state is strictly ephemeral in React component state and resets on month navigation and page refresh.

**Non-Goals:**
- Server-side query parameters, Supabase query changes, or cross-month search.
- Persisting filters or sort order in URL search params, `localStorage`, or user preferences.
- Filtering monthly bucket benchmarks or category budget comparisons.

## Decisions

### 1. Pure filter and sort helpers in `src/lib/budget.ts`
- **Choice**: Define `TransactionFilterState`, `TransactionSortField`, `TransactionSortDirection`, `TransactionSortState`, `filterTransactions()`, and `sortTransactions()` in `src/lib/budget.ts` (alongside `sortTransactionsByRecentDate`).
- **Rationale**: `src/lib/budget.ts` already owns `sortTransactionsByRecentDate`, `BUCKETS`, and `getBucketLabel`. Pure functions make edge cases (null categories/buckets, inclusive date bounds, tie-breaking) straightforward to unit-test in `src/lib/budget.test.ts` without mounting the full page.
- **Alternative considered**: Inline `useMemo` logic inside `ExpensesPage.tsx`. Rejected because it mixes UI state with sorting/null-handling edge cases and makes `ExpensesPage.tsx` harder to maintain.

### 2. Multi-select filter controls using `DropdownMenuCheckboxItem`
- **Choice**: Export `DropdownMenuCheckboxItem` from `src/components/ui/dropdown-menu.tsx` using `DropdownMenuPrimitive.CheckboxItem` and `Check` from `lucide-react`. Render one dropdown button per multi-select field (`Type`, `Category`, `Bucket`) with a live selection badge/summary (e.g., `Category (2)`), using `onSelect={(e) => e.preventDefault()}` so users can toggle multiple checkboxes without the menu closing after each click.
- **Rationale**: Reuses the already-installed `@radix-ui/react-dropdown-menu` dependency without adding new packages, and provides keyboard-accessible multi-select menus that stay compact on mobile.
- **Alternative considered**: Inline pill/chip toggle lists for all 20+ categories. Rejected because 20+ category chips would overwhelm the card header on mobile viewports.

### 3. Special sentinel values for `null` Category and Bucket
- **Choice**: Use dedicated sentinel keys (e.g., `UNCATEGORIZED_FILTER_KEY = '__uncategorized__'` and `NO_BUCKET_FILTER_KEY = '__no_bucket__'`) inside the selected Category/Bucket sets so users can filter for uncategorized or unbucketed `income` transactions.
- **Rationale**: Avoids overloading empty-set semantics (empty set = "All") and cleanly separates `null` from valid UUIDs or `BucketId` values.

### 4. Sort semantics and null ordering
- **Choice**:
  - `date`: compares `occurred_on` (and `created_at` as tie-breaker) in the chosen direction.
  - `category`: compares resolved category name (`categoryMap.get(tx.category_id)`) via `localeCompare`; `null` / missing categories always sort after categorized transactions regardless of `asc`/`desc`.
  - `bucket`: compares `getBucketLabel(tx.bucket)` via `localeCompare`; `null` buckets always sort after bucketed transactions regardless of `asc`/`desc`.
  - `type`: compares `'expense'` vs `'income'` via `localeCompare`.
  - All non-date sorts fall back to `occurred_on` descending, then `created_at` descending on ties.
- **Rationale**: Keeping missing values (`null`) at the bottom in both ascending and descending order prevents uncategorized/unbucketed income rows from cluttering the top when users sort ascending to inspect categories or buckets.

### 5. State lifecycle in `ExpensesPage`
- **Choice**: Store `filters` and `sort` in `React.useState` in `ExpensesPage`, derive `filteredAndSortedExpenses` via `React.useMemo`, and reset both `filters` and `sort` inside the month-navigation handler (or `useEffect` keyed on `monthKey`). Keep `benchmarks` and `categoryComparison` bound to the unfiltered `expenses` array.
- **Rationale**: Directly satisfies ephemeral non-persistence on refresh and full reset on month navigation without side effects on monthly summaries.

## Risks / Trade-offs

- **Radix DropdownMenu in jsdom tests**: `@radix-ui/react-dropdown-menu` uses portals and pointer events. → Mitigation: `ExpensesPage.test.tsx` already sets pointer/scroll polyfills for Radix Select; verify `userEvent` clicks work cleanly with `DropdownMenuCheckboxItem` in Vitest.
- **Date range bounds across months**: Manually typing a `From`/`To` date outside the active month yields an empty filtered list rather than fetching other months. → Mitigation: Set `min={monthRange.startDate}` and `max={monthRange.endDate}` on the date inputs and show the filtered empty state with `Clear filters`.
