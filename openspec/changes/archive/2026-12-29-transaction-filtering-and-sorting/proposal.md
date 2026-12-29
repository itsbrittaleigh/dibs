# Proposal

## Why

The monthly Transactions section on `/` currently displays all transactions in a fixed most-recent-date order, making it tedious to inspect spending for specific categories, buckets, transaction types, or date spans within a busy month. Adding client-side filtering and sorting lets users slice and order their monthly transaction list without adding backend complexity or persisting transient view state across refreshes.

## What Changes

- Add client-side multi-select filtering to the Transactions section for **Category** (including `Uncategorized`), **Bucket** (including `No bucket`), and **Type** (`Expense`, `Income`).
- Add client-side **Date** range filtering (`From` / `To` within the active month) to the Transactions section.
- Add client-side sorting to the Transactions section by **Date** (default, newest first), **Category**, **Bucket**, and **Type**, with an ascending/descending direction toggle.
- Display a filtered count indicator, a `Clear filters` action, and a distinct empty state when no transactions match active filters.
- Keep all filter and sort state ephemeral in client memory: reset on page refresh and reset to defaults when navigating between months.
- Keep monthly bucket benchmarks and category budget comparisons reflecting full-month totals regardless of active transaction filters.

## Capabilities

### New Capabilities

_(None)_

### Modified Capabilities

- `expense-tracking`: Extend monthly transaction listing with ephemeral client-side multi-select filtering (category, bucket, type), date-range filtering, and configurable sorting (date, category, bucket, type) while preserving full-month default ordering and month-switch/refresh resets.

## Impact

- `src/pages/ExpensesPage.tsx`: Filter/sort state, controls in the Transactions card header/toolbar, filtered empty state, and month-navigation reset.
- `src/lib/budget.ts` (or a dedicated pure helper module): Pure client-side transaction filtering and sorting functions.
- `src/components/ui/dropdown-menu.tsx`: Add `DropdownMenuCheckboxItem` wrapper for multi-select filter menus.
- `src/pages/ExpensesPage.test.tsx` and unit tests: Automated test coverage for filtering, sorting, null-value handling, and reset behavior.
