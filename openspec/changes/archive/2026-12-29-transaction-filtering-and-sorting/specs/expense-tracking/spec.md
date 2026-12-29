# Spec Delta

## MODIFIED Requirements

### Requirement: Expense creation and listing
The system SHALL allow authenticated users to create transactions (`expense` requiring both `bucket` and `category`; `income` with optional `bucket` and `category`), date, and optional note, and view their monthly transaction list ordered by most recent date by default.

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
- **WHEN** an authenticated user views, adds, or edits transactions across different dates in the selected month without changing the active sort
- **THEN** the system orders the transaction list by date descending so the most recent transactions appear at the top

## ADDED Requirements

### Requirement: Client-side transaction filtering
The system SHALL allow authenticated users to filter the active month's Transactions list client-side by multi-select Category (including `Uncategorized`), multi-select Bucket (including `No bucket`), multi-select Type (`expense` or `income`), and Date range (`From` and `To` dates), combining active filter fields with logical AND and selected options within a field with logical OR, without altering monthly benchmark or category budget totals.

#### Scenario: Multi-select filtering by category, bucket, and type
- **WHEN** an authenticated user selects multiple categories, buckets, or types in the Transactions filter controls
- **THEN** the system displays only transactions matching at least one selected option in each active filter field while keeping monthly benchmarks and category budget comparisons based on all transactions for the month

#### Scenario: Filtering for uncategorized or unbucketed income transactions
- **WHEN** an authenticated user selects `Uncategorized` in the Category filter or `No bucket` in the Bucket filter
- **THEN** the system includes transactions whose category or bucket is `null` in the matching results

#### Scenario: Filtering by date range
- **WHEN** an authenticated user enters a `From` date, a `To` date, or both
- **THEN** the system displays only transactions whose `occurred_on` date falls within the inclusive range

#### Scenario: No transactions match active filters
- **WHEN** active filters exclude every transaction in a non-empty month
- **THEN** the system displays a filtered empty state message and a `Clear filters` action that resets all active filters

### Requirement: Client-side transaction sorting
The system SHALL allow authenticated users to sort the active month's Transactions list client-side by Date, Category, Bucket, or Type in ascending or descending order, defaulting to Date descending and placing transactions with missing Category or Bucket values after populated values.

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
