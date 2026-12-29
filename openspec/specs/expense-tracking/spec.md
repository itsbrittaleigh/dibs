# expense-tracking Specification

## Purpose

Defines the core expense and category data model and minimal end-to-end CRUD operations for recording and managing personal expenses.

## Requirements

### Requirement: Single-currency expense storage in minor units
The system SHALL store each expense amount as a non-negative integer in minor currency units (cents) under a single configured default currency.

#### Scenario: Creating an expense with a decimal amount
- **WHEN** an authenticated user enters an expense amount such as `12.50`
- **THEN** the system stores the amount as `1250` minor units and displays it formatted as `$12.50`

#### Scenario: Rejecting invalid or negative amounts
- **WHEN** an authenticated user submits an expense with a non-positive or non-numeric amount
- **THEN** the system prevents submission and displays a validation error

### Requirement: User-scoped expense categories
The system SHALL allow authenticated users to create, select, and delete categories to organize their transactions—with full category management (listing, creating, and deleting) on the dedicated Settings view (`/settings`) and inline category creation available within the transaction form—while preventing duplicate category names and blocking deletion of categories referenced by existing transactions.

#### Scenario: Creating a category
- **WHEN** an authenticated user submits a new category name on `/settings`
- **THEN** the system persists the category scoped to that user, adds it to the Settings category list, and makes it selectable for transactions

#### Scenario: Creating a category inline from the transaction form
- **WHEN** an authenticated user enters and submits a new category name inside the Add or Edit transaction modal
- **THEN** the system persists the category scoped to that user and selects it in the transaction form

#### Scenario: Duplicate category name prevented per user
- **WHEN** an authenticated user attempts to create a category with a name they already have
- **THEN** the system rejects the duplicate and displays a clear error

#### Scenario: Deleting an unused category
- **WHEN** an authenticated user deletes a category on `/settings` that has no referencing transactions
- **THEN** the system removes the category from persistence and updates the category list

#### Scenario: Blocking deletion of a category in use
- **WHEN** an authenticated user attempts to delete a category on `/settings` referenced by one or more transactions
- **THEN** the system prevents deletion and displays an error explaining that the category is in use

#### Scenario: Monthly view does not expose category management modal
- **WHEN** an authenticated user views the monthly transactions header on `/`
- **THEN** the header provides month navigation and transaction creation without a `Categories` button or category-management modal

### Requirement: Expense creation and listing
The system SHALL allow authenticated users to create transactions (`expense` requiring both `bucket` and `category`; `income` with optional `bucket` and `category`), date, and optional note, and view their monthly transaction list ordered by most recent date.

#### Scenario: Adding a new expense
- **WHEN** an authenticated user submits a valid `expense` form with amount, date, bucket, and category
- **THEN** the system persists the expense for that user and shows it in the transaction list

#### Scenario: Rejecting an expense without a bucket or category
- **WHEN** an authenticated user attempts to submit an `expense` without selecting both a bucket and a category
- **THEN** the system prevents submission and displays a validation error

#### Scenario: Empty expense list state
- **WHEN** an authenticated user has no recorded transactions in the selected month
- **THEN** the system displays an empty state prompting them to add a transaction

#### Scenario: Transactions ordered by most recent date
- **WHEN** an authenticated user views, adds, or edits transactions across different dates in the selected month
- **THEN** the system orders the transaction list by date descending so the most recent transactions appear at the top

### Requirement: Expense editing and deletion
The system SHALL allow authenticated users to update or delete their existing transactions.

#### Scenario: Editing an existing expense
- **WHEN** an authenticated user updates the type, amount, date, bucket, category, or note of an existing transaction and saves
- **THEN** the system persists the updated values (enforcing expense bucket/category requirements when type is `expense`) and reflects them in the transaction list

#### Scenario: Deleting an expense
- **WHEN** an authenticated user deletes an existing transaction
- **THEN** the system removes the transaction from persistence and updates the transaction list

### Requirement: Transaction types for income and expenses
The system SHALL support a `type` of either `expense` or `income` on each transaction, storing both in minor currency units (cents) and displaying them distinctly in the transaction list.

#### Scenario: Recording an unbucketed income transaction
- **WHEN** an authenticated user submits an `income` transaction with amount `2500.00`, date, and no category or bucket
- **THEN** the system persists the transaction with `type` `income`, `amount_cents` `250000`, `category_id` `null`, and `bucket` `null`

#### Scenario: Recording a bucketed reimbursement income transaction
- **WHEN** an authenticated user submits an `income` transaction with category `Travel` and bucket `Fun`
- **THEN** the system persists the transaction with `type` `income`, category `Travel`, and bucket `Fun`

### Requirement: Default category seeding
The system SHALL seed each user's category list with the 20 default categories (`Cell phone service`, `Charitable donation`, `Debt`, `Entertainment`, `Groceries`, `Health and fitness`, `Insurance`, `Internet service`, `Investing`, `Miscellaneous`, `Pet care`, `Rent/mortgage`, `Restaurants`, `Saving`, `School`, `Stuff I wanted`, `Television`, `Transportation`, `Travel`, `Utilities`) when they have no categories, without automatic bucket assignment.

#### Scenario: Seeding default categories for a user
- **WHEN** an authenticated user without existing categories loads their categories
- **THEN** the system creates all 20 default categories scoped to that user

#### Scenario: Categories and buckets remain independent
- **WHEN** an authenticated user selects any category in the transaction form
- **THEN** the system does not automatically change or pre-fill the selected bucket
