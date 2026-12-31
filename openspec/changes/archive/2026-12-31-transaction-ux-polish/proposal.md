# Proposal

## Why

The core expense tracking, filtering, and sorting functionality is in place, but day-to-day transaction entry and list review still have friction: accidental single-click deletes have no confirmation, adding transactions in past/future months defaults to today's date, and finding or scanning transactions lacks note search, amount sorting, active filter chips, and human-readable dates.

## What Changes

- **Transaction entry ergonomics**:
  - Auto-focus the Amount input when opening the Add/Edit transaction dialog.
  - Default the Date input to today when viewing the current month, or a date within the viewed month (first day of the viewed month) when viewing a past or future month.
  - Collapse the inline "New category" input behind a `+ New category` toggle in the transaction dialog to reduce visual clutter.
  - Add a `Save & add another` action when creating a new transaction so users can log multiple receipts without reopening the dialog.
- **Transaction list, filtering, and sorting**:
  - Add client-side text search on transaction notes (`search` in `TransactionFilterState`) in the Transactions card.
  - Add `amount` as a client-side sort field (`date`, `amount`, `category`, `bucket`, `type`).
  - Display removable active filter chips above the Transactions list whenever any filter is active.
  - Format transaction dates in a human-readable format (e.g. `Dec 31` instead of `2026-12-31`).
- **Delete safety**:
  - Require confirmation via a confirmation dialog before deleting a transaction.

## Capabilities

### New Capabilities

<!-- None: all changes refine existing expense-tracking behaviors. -->

### Modified Capabilities

- `expense-tracking`: Update transaction creation/deletion requirements (delete confirmation, smart default date for viewed month, collapsible inline category creation, save-and-add-another flow, friendly date display) and extend client-side filtering/sorting requirements (note text search, active filter chips, amount sorting).

## Impact

- **UI**: `src/pages/ExpensesPage.tsx` (transaction dialog, delete confirmation dialog, search input, filter chips, friendly date rendering, sort selector).
- **Logic**: `src/lib/budget.ts` (`TransactionFilterState` search field, `TransactionSortField` `'amount'`, `filterTransactions`, `sortTransactions`, `hasActiveTransactionFilters`, date formatting helper).
- **Tests**: `src/lib/budget.test.ts` and `src/pages/ExpensesPage.test.tsx`.
- **Database / API**: None (all filtering, sorting, and UX improvements are client-side).
