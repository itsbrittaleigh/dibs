# Spec Delta

## MODIFIED Requirements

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
