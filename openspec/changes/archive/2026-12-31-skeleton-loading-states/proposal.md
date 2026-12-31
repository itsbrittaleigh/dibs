# Proposal

## Why

Both `/` (`ExpensesPage`) and `/settings` (`SettingsPage`) currently replace entire sections with plain single-line loading text (`"Loading transactions..."`, `"Loading settings..."`) or display stale/$0.00 summary values while data fetches are in flight, causing noticeable layout shift when content resolves. Adding layout-matched skeleton loading states preserves spatial stability and eliminates stale-data flashes.

## What Changes

- Add a reusable `<Skeleton />` UI primitive (`src/components/ui/skeleton.tsx`).
- Update `ExpensesPage` (`/`) to render skeleton placeholders inside the Income/Net Spend summary card, the 3 Bucket cards (`Needs`, `Fun`, `Future you`), and the Transactions list (5 skeleton rows) while loading, with an accessible `role="status"` loading announcement.
- Separate static reference data loading (`categories`, `allocations`, `budgetSnapshots`) from month-scoped `listExpenses(monthRange)` on `ExpensesPage` so navigating between months does not re-fetch static data or cause the Category budget card to pop in and out.
- Update `SettingsPage` (`/settings`) to render a skeleton matching its two-column `md:grid-cols-[220px_1fr]` layout (sidebar nav placeholders + form card skeleton) while loading, with an accessible `role="status"` loading announcement.

## Capabilities

### New Capabilities

<!-- None: skeleton loading refines existing loading indicator behavior. -->

### Modified Capabilities

- `responsive-shell`: Extend `Accessible navigation and form feedback` to specify layout-matched skeleton loading states on `/` and `/settings` with accessible status announcements.

## Impact

- **UI Primitives**: `src/components/ui/skeleton.tsx` (new).
- **Pages**: `src/pages/ExpensesPage.tsx`, `src/pages/SettingsPage.tsx`.
- **Tests**: `src/pages/ExpensesPage.test.tsx`, `src/pages/SettingsPage.test.tsx`.
- **Database / API**: None.
