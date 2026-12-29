# Design

## Context

Currently, `App.tsx` defines a single protected route (`/`) rendering `ExpensesPage` inside `AppShell`. `AppShell` (`src/components/AppShell.tsx`) renders a sticky top header with the `dibs` brand on the left and user email + `Sign out` on the right, with no route navigation links. `ExpensesPage` (`src/pages/ExpensesPage.tsx`) houses both month-scoped transaction/benchmark views and two modal dialogs (`Targets` and `Categories`) triggered from the monthly header.

See `proposal.md` for motivation. Existing data helpers (`@/lib/allocations`, `@/lib/categories`, `validateAllocations` in `@/lib/budget`) already persist global per-user state and require no backend or schema changes.

## Goals / Non-Goals

**Goals:**
- Separate global configuration (`Targets`, `Categories`) from the monthly view into a dedicated `/settings` route (`SettingsPage`).
- Add accessible, responsive top-level navigation (`Monthly` and `Settings`) in `AppShell`.
- Preserve inline category creation inside the Add/Edit transaction modal on `ExpensesPage`.

**Non-Goals:**
- Modifying database tables, RLS policies, or Supabase queries.
- Adding new global settings beyond bucket target allocations and categories.
- Refactoring `ExpensesPage` transaction state into a global client store.

## Decisions

1. **Single `/settings` route with two cards instead of separate `/targets` and `/categories` routes**
   - *Rationale*: Both targets and categories are lightweight global preferences; grouping them on one `/settings` page keeps `AppShell` navigation minimal (`Monthly` | `Settings`) on mobile viewports (`375px`) and avoids two nearly empty pages.
   - *Alternative*: Separate `/targets` and `/categories` top-level routes—rejected because it adds header clutter without enough content per page.

2. **Brand home link on the left + icon-driven controls on the top right**
   - *Rationale*: Removing the `Monthly` and `Settings` text tabs keeps the header minimal and uncluttered on mobile (`375px`) and desktop. Linking the `dibs` brand (`NavLink` to `/` with `end`) provides intuitive home navigation, while a Settings gear icon (`NavLink` to `/settings` with `aria-label="Settings"` and active-route styling) in the top right clearly separates global configuration from the monthly workspace.
   - *Alternative*: Left-aligned `Monthly` | `Settings` text tabs—rejected because global settings and account controls belong in the top-right utility area rather than alongside primary content.

3. **User avatar dropdown menu to the right of the Settings gear icon**
   - *Rationale*: Replacing the inline email text and `Sign out` button with an avatar trigger (rendering `user.user_metadata.avatar_url` / `picture` with an `onError` fallback to a `Lucide` `User` icon) keeps the header compact across all viewports. Clicking the trigger opens an accessible dropdown menu (`@radix-ui/react-dropdown-menu`) displaying the user's info (email / name) and a `Sign out` action.
   - *Alternative*: Dedicated `/account` route—rejected because a compact dropdown provides faster access to sign-out without adding another route.

3. **Keep inline category creation in `ExpensesPage` transaction modal**
   - *Rationale*: Users often realize a category is missing mid-entry; keeping the `"New category name..."` input inside the modal prevents losing unsaved form fields, while `/settings` owns listing and deleting categories.
   - *Alternative*: Removing inline creation—rejected due to workflow friction when logging transactions.

4. **Independent data fetching on `SettingsPage` and `ExpensesPage`**
   - *Rationale*: Each route mounts inside `AppShell` and fetches its own fresh data (`getBucketAllocations`, `listCategories`) on mount, so navigating back to `/` after editing `/settings` automatically reflects updated targets and categories without introducing a global context/cache.

## Risks / Trade-offs

- **Broken or missing avatar URLs**: OAuth `avatar_url` may be absent (email/password users) or fail to load → Mitigation: Track image error state and fall back cleanly to a `User` icon.
- **Test coverage coupling**: `ExpensesPage.test.tsx` currently tests `Targets` and `Categories` dialogs directly → Mitigation: Move those test cases into `SettingsPage.test.tsx` and add navigation/Shell tests so all behavior remains covered.
