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
- **WHEN** an authenticated user reveals the inline new-category input via the `+ New category` toggle inside the Add or Edit transaction modal and submits a new category name
- **THEN** the system persists the category scoped to that user, selects it in the transaction form, and collapses the inline input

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
The system SHALL allow authenticated users to create transactions (`expense` requiring both `bucket` and `category`; `income` with optional `bucket` and `category`), date, and optional note, and view their monthly transaction list ordered by most recent date by default with human-readable dates.

#### Scenario: Adding a new expense
- **WHEN** an authenticated user submits a valid `expense` form with amount, date, bucket, and category
- **THEN** the system persists the expense for that user and shows it in the transaction list

#### Scenario: Auto-focus and smart default date when opening Add transaction
- **WHEN** an authenticated user opens the Add transaction modal
- **THEN** the system focuses the Amount input and defaults the Date input to today when viewing the current month, or to the first day of the viewed month when viewing a past or future month

#### Scenario: Saving and adding another transaction
- **WHEN** an authenticated user clicks `Save & add another` on a valid new transaction form
- **THEN** the system persists the transaction, adds it to the monthly list if its date is in the viewed month, resets the amount and note fields while keeping the modal open, and focuses the Amount input for the next entry

#### Scenario: Rejecting an expense without a bucket or category
- **WHEN** an authenticated user attempts to submit an `expense` without selecting both a bucket and a category
- **THEN** the system prevents submission and displays a validation error

#### Scenario: Empty expense list state
- **WHEN** an authenticated user has no recorded transactions in the selected month
- **THEN** the system displays an empty state prompting them to add a transaction

#### Scenario: Transactions ordered by most recent date
- **WHEN** an authenticated user views, adds, or edits transactions across different dates in the selected month without changing the active sort
- **THEN** the system orders the transaction list by date descending so the most recent transactions appear at the top

#### Scenario: Friendly date display in transaction list
- **WHEN** an authenticated user views transactions in the monthly list
- **THEN** each transaction displays its date in a human-readable month-and-day format (such as `Dec 31`) rather than raw `YYYY-MM-DD`

### Requirement: Expense editing and deletion
The system SHALL allow authenticated users to update or delete their existing transactions, requiring explicit confirmation before deleting a transaction.

#### Scenario: Editing an existing expense
- **WHEN** an authenticated user updates the type, amount, date, bucket, category, or note of an existing transaction and saves
- **THEN** the system persists the updated values (enforcing expense bucket/category requirements when type is `expense`) and reflects them in the transaction list

#### Scenario: Deleting an expense
- **WHEN** an authenticated user clicks the delete action on a transaction and confirms deletion in the confirmation dialog
- **THEN** the system removes the transaction from persistence, closes the confirmation dialog, and updates the transaction list

#### Scenario: Canceling deletion of an expense
- **WHEN** an authenticated user clicks the delete action on a transaction and cancels or dismisses the confirmation dialog
- **THEN** the system leaves the transaction unchanged in persistence and in the transaction list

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

### Requirement: Client-side transaction filtering
The system SHALL allow authenticated users to filter the active month's Transactions list client-side by note text search, multi-select Category, Bucket, and Type, and Date range (`From`/`To`), combining active fields with AND and options within a field with OR, displaying removable active filter chips without altering monthly benchmark or category budget totals.

#### Scenario: Searching transactions by note text
- **WHEN** an authenticated user enters text in the Transactions search input
- **THEN** the system displays only transactions whose note contains that text (case-insensitive) while keeping monthly benchmarks and category budget comparisons based on all transactions for the month

#### Scenario: Multi-select filtering by category, bucket, and type
- **WHEN** an authenticated user selects multiple categories, buckets, or types in the Transactions filter controls
- **THEN** the system displays only transactions matching at least one selected option in each active filter field while keeping monthly benchmarks and category budget comparisons based on all transactions for the month

#### Scenario: Filtering for uncategorized or unbucketed income transactions
- **WHEN** an authenticated user selects `Uncategorized` in the Category filter or `No bucket` in the Bucket filter
- **THEN** the system includes transactions whose category or bucket is `null` in the matching results

#### Scenario: Filtering by date range
- **WHEN** an authenticated user enters a `From` date, a `To` date, or both
- **THEN** the system displays only transactions whose `occurred_on` date falls within the inclusive range

#### Scenario: Displaying and removing active filter chips
- **WHEN** one or more filters (search, type, category, bucket, or date range) are active
- **THEN** the system renders a removable chip for each active filter above the transaction list, and clicking a chip removes that specific filter

#### Scenario: No transactions match active filters
- **WHEN** active filters exclude every transaction in a non-empty month
- **THEN** the system displays a filtered empty state message and a `Clear filters` action that resets all active filters

### Requirement: Client-side transaction sorting
The system SHALL allow authenticated users to sort the active month's Transactions list client-side by Date, Amount, Category, Bucket, or Type in ascending or descending order, defaulting to Date descending and placing transactions with missing Category or Bucket values after populated values.

#### Scenario: Sorting by amount
- **WHEN** an authenticated user selects Amount as the sort field and toggles ascending or descending order
- **THEN** the system orders the filtered transactions by `amount_cents` in the selected direction and breaks ties by most recent date

#### Scenario: Sorting by category, bucket, or type
- **WHEN** an authenticated user selects Category, Bucket, or Type as the sort field and toggles ascending or descending order
- **THEN** the system orders the filtered transactions by that field's display label in the selected direction, places uncategorized or unbucketed entries last, and breaks ties by most recent date

#### Scenario: Sorting by date ascending and descending
- **WHEN** an authenticated user selects Date as the sort field and toggles between descending and ascending order
- **THEN** the system orders transactions from newest to oldest in descending mode and oldest to newest in ascending mode

### Requirement: Ephemeral filter and sort state
The system SHALL keep transaction filter and sort state in client memory only, resetting all filters and restoring the default Date-descending sort on page refresh and when navigating to a different month.

#### Scenario: Resetting filters and sort on month navigation
- **WHEN** an authenticated user has active filters or a non-default sort applied and navigates to the previous or next month
- **THEN** the system clears all filters and resets the sort to Date descending for the newly selected month

#### Scenario: Not persisting filters or sort across page refresh
- **WHEN** an authenticated user refreshes the page after applying filters or changing the sort
- **THEN** the system loads the monthly Transactions list with no active filters and the default Date-descending sort
