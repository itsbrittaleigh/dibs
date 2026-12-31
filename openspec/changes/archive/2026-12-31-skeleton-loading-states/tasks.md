# Tasks

## 1. Skeleton UI Primitive

- [x] 1.1 Create `src/components/ui/skeleton.tsx` exporting `Skeleton` (`animate-pulse rounded-md bg-muted`, `aria-hidden="true"`) and verify TypeScript compilation passes (`npx tsc --noEmit`).

## 2. ExpensesPage Skeletons & Decoupled Static Data

- [x] 2.1 Separate static reference data loading (`listCategories`, `getBucketAllocations`, `listCategoryBudgets`) from month-scoped `listExpenses(monthRange)` in `src/pages/ExpensesPage.tsx` so month navigation does not re-fetch static data or pop the Category budget card; verify existing tests pass (`npm test -- --run src/pages/ExpensesPage.test.tsx`).
- [x] 2.2 Render `<Skeleton />` placeholders inside the Summary card, the 3 Bucket cards, and 5 Transaction list rows while loading on `src/pages/ExpensesPage.tsx` (with an `sr-only` `role="status"` `"Loading transactions..."` announcement), and add component tests verifying skeleton rendering during pending fetches in `src/pages/ExpensesPage.test.tsx`.

## 3. SettingsPage Skeletons

- [x] 3.1 Replace the single-line `"Loading settings..."` text in `src/pages/SettingsPage.tsx` with a two-column `md:grid-cols-[220px_1fr]` skeleton matching the sidebar navigation and settings card (with an `sr-only` `role="status"` `"Loading settings..."` announcement), and add a component test verifying skeleton rendering during pending fetches in `src/pages/SettingsPage.test.tsx`.

## 4. Verification

- [x] 4.1 Run the full test suite and production build (`npm test && npm run build`) and verify all tests pass with zero TypeScript or build errors.
