# Design

## Context

`ExpensesPage.tsx` currently initializes `loading` to `true` and re-fetches `listExpenses`, `listCategories`, `getBucketAllocations`, and `listCategoryBudgets` on every `monthKey` change. During loading, the summary and bucket cards render `$0.00` or previous-month numbers, the Category budget card disappears/reappears, and the Transactions card collapses to a single line (`Loading transactions...`). `SettingsPage.tsx` replaces its entire `md:grid-cols-[220px_1fr]` grid with a single line (`Loading settings...`). See `proposal.md` for motivation.

## Goals / Non-Goals

**Goals:**
- Provide a reusable `<Skeleton />` UI primitive matching existing `src/components/ui/*` styling.
- Render layout-matched skeleton placeholders on `ExpensesPage` and `SettingsPage` during loading.
- Preserve `role="status"` loading announcements for screen readers and tests.
- Avoid re-fetching static reference data (`categories`, `allocations`, `budgetSnapshots`) on month navigation in `ExpensesPage`.

**Non-Goals:**
- Replacing `RouteGuards.tsx` session loading text.
- Adding a global state manager or external data-fetching library (plain React `useState`/`useEffect` is sufficient).

## Decisions

1. **Reusable `<Skeleton />` component (`src/components/ui/skeleton.tsx`)**
   - Simple `React.HTMLAttributes<HTMLDivElement>` wrapper using `cn('animate-pulse rounded-md bg-muted', className)` and `aria-hidden="true"` by default.
   - Alternative: inline `animate-pulse` divs everywhere. A shared primitive keeps markup consistent and concise.

2. **Decouple static data fetch from `monthRange` in `ExpensesPage.tsx`**
   - Load `listCategories()`, `getBucketAllocations()`, and `listCategoryBudgets()` in a mount `useEffect` (with a `staticLoaded` / `staticLoading` state), and load `listExpenses(monthRange)` in the `monthKey`-dependent `useEffect`.
   - `loading` is `expensesLoading || staticLoading` (or `expensesLoading` for month switches once static data is loaded), so `budgetSnapshots` and `allocations` stay in state across month switches and the Category budget card never pops out and back in.
   - Note: `ExpensesPage.test.tsx` mocks these functions; tests that switch months expect `listExpenses` to be called again, and will still pass (actually cleaner since static mocks don't need extra calls).

3. **Accessible status announcements**
   - Include `<span className="sr-only" role="status">Loading transactions...</span>` in `ExpensesPage` and `<span className="sr-only" role="status">Loading settings...</span>` in `SettingsPage` inside the skeleton containers so assistive tech and existing/new tests can detect the loading state.

## Risks / Trade-offs

- **Existing test assertions on month switch** → Verify `ExpensesPage.test.tsx` and `SettingsPage.test.tsx` don't break when static data isn't re-fetched on month navigation.
