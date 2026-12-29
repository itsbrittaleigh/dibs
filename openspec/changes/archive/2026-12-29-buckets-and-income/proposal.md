# Proposal

## Why

`dibs` currently tracks personal expenses in a flat list with no income tracking, no budgeting framework, and no time windowing. Adding a 50/30/20 bucket budgeting model (`Needs`, `Fun`, `Future you`) with monthly benchmarking against recorded income turns `dibs` from a basic expense log into an actionable monthly budget tracker.

## What Changes

- **Transaction types (`expense` and `income`)**: Extend transactions to support both `expense` and `income` types.
- **Three immutable buckets**: Introduce `Needs`, `Fun`, and `Future you` as fixed system buckets that users cannot add, remove, or rename.
- **Bucket & category requirements**:
  - **BREAKING** for expense creation/editing: Expenses require both a `bucket` and a `category`.
  - Income transactions allow optional `bucket` and `category` (e.g., recording a Travel reimbursement as `income`, `Travel`, `Fun`).
- **Default & user-managed categories**: Seed 20 default categories per user (`Cell phone service`, `Charitable donation`, `Debt`, `Entertainment`, `Groceries`, `Health and fitness`, `Insurance`, `Internet service`, `Investing`, `Miscellaneous`, `Pet care`, `Rent/mortgage`, `Restaurants`, `Saving`, `School`, `Stuff I wanted`, `Television`, `Transportation`, `Travel`, `Utilities`). Users can add and delete categories, with deletion prevented while any transaction references the category. Categories and buckets remain completely independent (no automatic bucket pre-fill).
- **User-configurable bucket allocations**: Default to `50%` Needs, `30%` Fun, `20%` Future you; users can customize their global target percentages as long as they sum to `100%`.
- **Monthly benchmark view**: Default to the current calendar month with previous/next month navigation. Total income is the sum of unbucketed income, paired with a green/red Income vs. Spend indicator (`Net Spend <= Total Income` vs. `Net Spend > Total Income`). Each bucket's net total (`bucket expenses - bucket income`) is benchmarked as a share of total net spend (`bucket net total / total net spend`, summing to `100%`) against the user's target percentage.

## Capabilities

### New Capabilities
- `bucket-budgeting`: Immutable three-bucket model (`Needs`, `Fun`, `Future you`), per-user 50/30/20 target allocation preferences, and monthly income-based benchmark calculations with month navigation.

### Modified Capabilities
- `expense-tracking`: Add transaction `type` (`expense` | `income`), required `bucket` and `category` on expenses (optional on income), 20 seeded default categories per user, and guarded category deletion.

## Impact

- **Database (`supabase/migrations/`)**: New migration updating `expenses` (adding `type`, `bucket`, migrating any existing rows safely), updating `categories` foreign key / seeding default categories, and adding a `bucket_allocations` (or user preferences) table with RLS policies.
- **Types & Data Layer (`src/types/database.ts`, `src/lib/`)**: Updated TypeScript types, transaction service, category deletion/seeding service, allocation service, and monthly benchmark calculation utilities.
- **UI (`src/pages/ExpensesPage.tsx`, new components)**: Month selector, 50/30/20 benchmark cards, allocation settings dialog, category management (add/delete), and updated transaction form supporting `expense` vs. `income` and bucket selection.
- **Tests (`src/**/*.test.ts(x)`)**: Unit and component tests for benchmark math, reimbursements, allocation validation, category seeding/deletion, and monthly navigation.
