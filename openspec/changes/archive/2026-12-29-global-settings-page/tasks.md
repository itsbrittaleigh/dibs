# Tasks

## 1. Settings Page & Route

- [x] 1.1 Create `src/pages/SettingsPage.tsx` with two responsive sections: Bucket Target Allocations (load/edit/validate/save via `getBucketAllocations`, `validateAllocations`, `saveBucketAllocations`) and Categories (load/create/delete via `listCategories`, `createCategory`, `deleteCategory` with duplicate and in-use error feedback), and verify `npm run build` type-checks cleanly
- [x] 1.2 Add `src/pages/SettingsPage.test.tsx` covering loading, target allocation validation (must sum to 100%) and saving, category creation, and unused/in-use category deletion, and verify all tests in `SettingsPage.test.tsx` pass
- [x] 1.3 Register the protected `/settings` route wrapped in `AppShell` inside `src/App.tsx` and verify route navigation works in tests

## 2. AppShell Top-Level Navigation & User Menu

- [x] 2.1 Add `@radix-ui/react-dropdown-menu` (and `src/components/ui/dropdown-menu.tsx`) for accessible dropdown menu support
- [x] 2.2 Update `src/components/AppShell.tsx` to remove `Monthly` and `Settings` text tabs, make the `dibs` brand a link to `/`, render a Settings gear icon (`NavLink` to `/settings` with `aria-label="Settings"` and active styling) in the top right, and render a user avatar menu button to its right (showing `avatar_url`/`picture` or a fallback `User` icon) that opens a dropdown with the user's email and `Sign out`
- [x] 2.3 Update `src/components/AppShell.test.tsx` to verify the brand home link, Settings gear icon link and active state, avatar image vs. fallback user icon, and dropdown menu displaying user email and triggering `signOut`

## 3. Monthly View Cleanup

- [x] 3.1 Update `src/pages/ExpensesPage.tsx` to remove the `Targets` and `Categories` header buttons, their modal dialogs, and unused allocation/category-management state, while preserving the inline `"New category name..."` quick-add input inside the Add/Edit transaction modal, and verify `npm run build` succeeds
- [x] 3.2 Update `src/pages/ExpensesPage.test.tsx` to remove assertions on the deleted `Targets`/`Categories` header dialogs, verify `Targets`/`Categories` buttons are absent from the monthly header, and verify inline category creation in the transaction modal still passes

## 4. Full Verification

- [x] 4.1 Run the full test suite (`npm test`) and production build (`npm run build`) and verify all tests and type/build checks pass
