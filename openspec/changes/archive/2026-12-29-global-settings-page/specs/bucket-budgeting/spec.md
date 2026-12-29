# Spec Delta

## MODIFIED Requirements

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
