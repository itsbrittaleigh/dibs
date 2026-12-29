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
The system SHALL allow authenticated users to create and select categories to organize their expenses.

#### Scenario: Creating a category
- **WHEN** an authenticated user submits a new category name
- **THEN** the system persists the category scoped to that user and makes it selectable for expenses

#### Scenario: Duplicate category name prevented per user
- **WHEN** an authenticated user attempts to create a category with a name they already have
- **THEN** the system rejects the duplicate and displays a clear error

### Requirement: Expense creation and listing
The system SHALL allow authenticated users to create expenses with amount, date, optional category, and optional note, and view their expense list ordered by most recent date.

#### Scenario: Adding a new expense
- **WHEN** an authenticated user submits a valid expense form
- **THEN** the system persists the expense for that user and shows it in the expense list

#### Scenario: Empty expense list state
- **WHEN** an authenticated user has no recorded expenses
- **THEN** the system displays an empty state prompting them to add their first expense

### Requirement: Expense editing and deletion
The system SHALL allow authenticated users to update or delete their existing expenses.

#### Scenario: Editing an existing expense
- **WHEN** an authenticated user updates the amount, date, category, or note of an existing expense and saves
- **THEN** the system persists the updated values and reflects them in the expense list

#### Scenario: Deleting an expense
- **WHEN** an authenticated user deletes an existing expense
- **THEN** the system removes the expense from persistence and updates the expense list
