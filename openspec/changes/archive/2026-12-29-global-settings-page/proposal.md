# Proposal

## Why

Bucket target allocations and expense categories are global, user-level settings rather than month-specific data. Keeping their `Targets` and `Categories` triggers inside the monthly transactions header conflates global configuration with monthly tracking and crowds the monthly toolbar.

## What Changes

- Add a dedicated protected `/settings` route (`SettingsPage`) wrapped in `AppShell` for managing global user settings:
  - **Bucket Target Allocations**: Edit and save global `Needs`, `Fun`, and `Future you` target percentages (must be non-negative integers summing to `100%`).
  - **Categories**: Create new categories, view the user's category list, and delete unused categories (preserving in-use deletion protection).
- Update `AppShell` header navigation: make the `dibs` brand on the left a link to `/` (removing `Monthly` and `Settings` text tabs), place a Settings gear icon (`NavLink` to `/settings` with `aria-label="Settings"` and active-route styling) in the top right, and replace the inline email + `Sign out` button with a user avatar menu to the right of the gear icon (profile image or fallback user icon opening a dropdown/popover with user info and `Sign out`).
- Remove the `Targets` and `Categories` buttons and their modal dialogs from `ExpensesPage`'s monthly header, leaving month navigation and `+ Add transaction`.
- Keep the inline `"New category name..."` quick-add input inside the Add/Edit transaction modal on `ExpensesPage` so users can still create a category on the fly while logging a transaction.

## Capabilities

### New Capabilities

<!-- None -->

### Modified Capabilities

- `responsive-shell`: Replace left-aligned text tabs with a `dibs` brand home link (`/`), a top-right Settings gear icon (`/settings`), and a user avatar dropdown menu for user info and sign-out, while ensuring the `/settings` view meets responsive and accessible layout requirements.
- `bucket-budgeting`: Move global bucket target allocation management from the monthly transaction header to the dedicated `/settings` view.
- `expense-tracking`: Move global category management (listing, creating, and deleting) from the monthly transaction header to the dedicated `/settings` view while preserving inline category creation in the transaction form.

## Impact

- **Routes & Pages**: `src/App.tsx` (new `/settings` route), new `src/pages/SettingsPage.tsx` (and unit tests).
- **Shell & Navigation**: `src/components/AppShell.tsx` and `src/components/AppShell.test.tsx` (brand link to `/`, top-right Settings gear icon to `/settings`, user avatar dropdown menu for user info and `Sign out`), plus `src/components/ui/dropdown-menu.tsx` (or Radix dropdown menu dependency).
- **Monthly View**: `src/pages/ExpensesPage.tsx` and `src/pages/ExpensesPage.test.tsx` (remove `Targets`/`Categories` header buttons and dialogs; keep inline category creation in the transaction modal).
- **Data Layer**: No database schema or API changes; reuses existing `@/lib/allocations` and `@/lib/categories`.
