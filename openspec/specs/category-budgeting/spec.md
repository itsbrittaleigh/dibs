# category-budgeting Specification

## Purpose

Defines effective-dated monthly category budget snapshots, user configuration on Settings, and optional monthly net-spend-vs-budget comparison on the main tracker view.

## Requirements

### Requirement: Effective-dated category budget snapshots
The system SHALL allow authenticated users to store category budget snapshots keyed by an effective calendar month (`YYYY-MM`), assigning a non-negative integer dollar limit in minor units (cents) to every category, defaulting to `$0.00` (`0` cents).

#### Scenario: Saving a new budget snapshot
- **WHEN** an authenticated user saves category limits with effective month `2026-12` (e.g., `$100.00` for `Entertainment`, `$500.00` for `Groceries`, and `$0.00` for remaining categories)
- **THEN** the system persists a snapshot for `2026-12` without modifying any prior snapshots

#### Scenario: Updating an existing effective-month snapshot
- **WHEN** an authenticated user saves category limits for an effective month that already has a saved snapshot
- **THEN** the system updates that snapshot's limits in place rather than creating a duplicate snapshot for the same month

#### Scenario: Rejecting negative or invalid limits
- **WHEN** an authenticated user submits a negative or non-numeric category limit
- **THEN** the system rejects the save and displays a validation error

### Requirement: Snapshot timeline resolution
For any calendar month `M`, the system SHALL resolve the active budget as the saved snapshot with the greatest `effective_month` less than or equal to `M`, or no budget if no snapshot exists on or before `M`.

#### Scenario: Historical month retains prior budget after a later change
- **WHEN** a user has a `2026-10` snapshot with `Entertainment = $200.00` and a `2026-12` snapshot with `Entertainment = $100.00`, and views `2026-11`
- **THEN** the active budget for `2026-11` is the `2026-10` snapshot (`Entertainment = $200.00`), while `2026-12` and `2027-01` use `Entertainment = $100.00`

#### Scenario: Month prior to any saved snapshot
- **WHEN** a user views `2026-09` and their earliest saved snapshot has `effective_month = 2026-10`
- **THEN** the system resolves no active budget for `2026-09`

### Requirement: Budget snapshot management on Settings
The system SHALL provide category budget management on `/settings`, allowing users to pick an effective month (prefilled from the active budget for that month), edit all category limits, save the snapshot, and view or delete saved snapshots.

#### Scenario: Prefilling limits from the active budget
- **WHEN** a user on `/settings` selects effective month `2026-12` while a `2026-10` snapshot is active
- **THEN** the category limit inputs prefill with the `2026-10` snapshot's values

#### Scenario: Deleting a saved snapshot
- **WHEN** a user deletes the `2026-12` snapshot from the saved versions list on `/settings`
- **THEN** the system removes the `2026-12` snapshot and `2026-12` falls back to the preceding snapshot (or no budget if none precedes it)

### Requirement: Category net-spend calculation
For a selected month with an active budget, the system SHALL compute each category's net spend as `category expense total - category income total` (treating category-tagged income as a reimbursement), independent of `Total Income` and bucket benchmarks, and SHALL default any category missing from the snapshot to `$0.00`.

#### Scenario: Category-tagged income offsets category spend
- **WHEN** `Groceries` has `$450.00` in `expense` transactions, `$100.00` in `income` transactions, and a `$500.00` budget limit
- **THEN** `Groceries` net spend is `$350.00` (`$150.00` remaining under budget)

#### Scenario: Category added after snapshot was saved
- **WHEN** a user creates a new category `Childcare` after saving the `2026-10` snapshot and views a month using that snapshot
- **THEN** `Childcare` defaults to a `$0.00` budget limit for that snapshot

### Requirement: Optional monthly budget comparison view
On `/`, when the selected month has an active budget, the system SHALL provide a toggleable/collapsible Category Budget comparison section showing each category's net spend against its limit and `Total Net Spend` against `Total Budgeted` (sum of all category limits), hiding categories with both `$0.00` budget and `$0.00` net spend.

#### Scenario: Toggling the monthly budget comparison
- **WHEN** an authenticated user views `/` for a month with an active budget and toggles the Category Budget section
- **THEN** the section expands or collapses to show or hide the per-category comparison and overall `Total Net Spend` vs. `Total Budgeted`

#### Scenario: Hiding unused zero-budget categories while surfacing unbudgeted spend
- **WHEN** `Television` has a `$0.00` limit and `$0.00` net spend, while `Travel` has a `$0.00` limit and `$120.00` net spend
- **THEN** `Television` is omitted from the comparison list, while `Travel` is shown as `$120.00` spent against `$0.00` budgeted (over budget)

#### Scenario: Month with no active budget
- **WHEN** an authenticated user views `/` for a month before their earliest budget snapshot (or has no snapshots)
- **THEN** the Category Budget comparison section is not shown as active (or indicates no budget is set for that month)
