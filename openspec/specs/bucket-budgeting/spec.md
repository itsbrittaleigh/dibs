# bucket-budgeting Specification

## Purpose

Defines the immutable three-bucket budgeting framework (`Needs`, `Fun`, `Future you`), per-user target allocation percentages, and monthly income-based benchmark calculations.

## Requirements

### Requirement: Three immutable budgeting buckets
The system SHALL define exactly three fixed buckets—`Needs`, `Fun`, and `Future you`—and SHALL NOT allow users to add, remove, or rename buckets.

#### Scenario: Viewing available buckets
- **WHEN** an authenticated user opens the transaction form or monthly benchmark view
- **THEN** the system presents `Needs`, `Fun`, and `Future you` as the only buckets, with no option to create, edit, or delete buckets

### Requirement: User-configurable bucket target allocations
The system SHALL default each user's bucket target percentages to `50%` for `Needs`, `30%` for `Fun`, and `20%` for `Future you`, and SHALL allow each user to customize their global target percentages on the dedicated Settings view (`/settings`) provided they are non-negative integers that sum to `100%`.

#### Scenario: Default allocations for a new user
- **WHEN** an authenticated user has not customized their bucket allocations
- **THEN** the system uses `50%` (`Needs`), `30%` (`Fun`), and `20%` (`Future you`) as their benchmark targets

#### Scenario: Updating custom allocations
- **WHEN** an authenticated user navigates to `/settings`, updates their targets to `60%` (`Needs`), `20%` (`Fun`), and `20%` (`Future you`), and saves
- **THEN** the system persists those allocations for that user and applies them across all months

#### Scenario: Rejecting allocations that do not sum to 100
- **WHEN** an authenticated user submits target percentages whose sum is not `100`
- **THEN** the system rejects the update and displays a validation error

#### Scenario: Monthly view does not expose target editing controls
- **WHEN** an authenticated user views the monthly transactions header on `/`
- **THEN** the header provides month navigation and transaction creation without a `Targets` button or target-editing modal

### Requirement: Monthly calendar window with navigation
The system SHALL display benchmarks and transactions for a single calendar month at a time, defaulting to the current calendar month with previous-month and next-month navigation.

#### Scenario: Defaulting to the current month
- **WHEN** an authenticated user opens the main tracker view
- **THEN** the system selects the current calendar month and shows only transactions and benchmarks for that month

#### Scenario: Navigating between months
- **WHEN** an authenticated user clicks previous month or next month
- **THEN** the system updates the active month, filters the transaction list to that month, and recalculates the monthly benchmarks

### Requirement: Spend-based monthly bucket benchmark and income comparison
For the selected month, the system SHALL calculate `Total Income` as the sum of unbucketed `income` transactions, `Total Net Spend` as the sum of all bucket net totals (`bucket expense total - bucket income total`), each bucket's actual percentage as `(bucket net total) / (Total Net Spend)` (irrespective of income), and SHALL display a green/red indicator comparing `Total Net Spend` against `Total Income`.

#### Scenario: Standard monthly benchmark calculation
- **WHEN** a month has `$4,000.00` in unbucketed income, `$1,600.00` in `Needs` expenses, and `$2,400.00` in `Fun` expenses
- **THEN** `Total Income` is `$4,000.00`, `Total Net Spend` is `$4,000.00` (green/within income), `Needs` actual percentage is `40%`, and `Fun` actual percentage is `60%` (summing to `100%`)

#### Scenario: Overspending income shows red indicator while bucket percentages still sum to 100%
- **WHEN** a month has `$3,000.00` in unbucketed income, `$2,000.00` in `Needs` expenses, and `$2,000.00` in `Fun` expenses
- **THEN** the income comparison shows a red over-income indicator (`-$1,000.00`), while `Needs` is `50%` and `Fun` is `50%` of total net spend

#### Scenario: Bucketed income offsets bucket spend as a reimbursement
- **WHEN** a month has `$4,000.00` in unbucketed income, `$1,000.00` in `Fun` expenses, `$200.00` in `Fun` income, and `$1,200.00` in `Needs` expenses
- **THEN** `Total Income` remains `$4,000.00`, `Fun` net total is `$800.00` (`40%` of `$2,000.00` net spend), and `Needs` net total is `$1,200.00` (`60%` of net spend)

#### Scenario: Month with zero net spend
- **WHEN** a month has `$0.00` in total net spend
- **THEN** the system displays `$0.00` for `Total Net Spend`, displays each bucket's dollar total, and displays `—` instead of a percentage for each bucket
