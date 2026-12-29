# Tasks

## 1. Pure Filtering and Sorting Utilities

- [x] 1.1 Define `TransactionFilterState`, `TransactionSortField`, `TransactionSortDirection`, `TransactionSortState`, `UNCATEGORIZED_FILTER_KEY`, `NO_BUCKET_FILTER_KEY`, `filterTransactions()`, and `sortTransactions()` in `src/lib/budget.ts`, and verify TypeScript compilation passes (`npm run build` or `npx tsc --noEmit`).
- [x] 1.2 Add unit tests in `src/lib/budget.test.ts` covering multi-select Category/Bucket/Type filtering (including `Uncategorized` and `No bucket`), inclusive `From`/`To` date-range filtering, sorting by Date/Category/Bucket/Type in ascending/descending order, null-last ordering, and date tie-breaking; verify `npx vitest run src/lib/budget.test.ts` passes.

## 2. Multi-Select UI Primitive

- [x] 2.1 Add and export `DropdownMenuCheckboxItem` in `src/components/ui/dropdown-menu.tsx` using `DropdownMenuPrimitive.CheckboxItem` and `Check` from `lucide-react`, and verify TypeScript compilation passes.

## 3. Transactions Card Controls and State in `ExpensesPage`

- [x] 3.1 Add ephemeral `filters` and `sort` React state in `src/pages/ExpensesPage.tsx` (defaulting to no active filters and `date` descending), derive `filteredAndSortedExpenses` via `React.useMemo`, and reset both `filters` and `sort` when `monthKey` changes; verify monthly benchmarks and category budget comparisons still use unfiltered `expenses`.
- [x] 3.2 Render the filter toolbar (multi-select dropdowns for Type, Category with `Uncategorized`, and Bucket with `No bucket`; `From` and `To` date inputs bounded to `monthRange`; `Clear filters` button; and filtered count indicator) and sort controls (`Sort by` `Select` for Date/Category/Bucket/Type and Asc/Desc toggle `Button`) inside the Transactions `Card` in `src/pages/ExpensesPage.tsx`, plus a distinct empty state with `Clear filters` when no transactions match active filters.
- [x] 3.3 Add integration tests in `src/pages/ExpensesPage.test.tsx` verifying multi-select filtering, date-range filtering, sorting by each field and direction, filtered empty state + `Clear filters`, unaltered monthly benchmarks, and reset of filters and sort on month navigation; verify `npx vitest run src/pages/ExpensesPage.test.tsx` passes.

## 4. Verification

- [x] 4.1 Run the full test suite and build (`npm test` and `npm run build`) and verify all tests and type/bundle checks pass without errors.
