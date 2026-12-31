# Spec Delta

## MODIFIED Requirements

### Requirement: Accessible navigation and form feedback
The system SHALL provide keyboard-accessible navigation, form labels, layout-matched skeleton loading indicators with accessible status announcements, and clear error states across all interactive views.

#### Scenario: Submitting a form while request is in flight
- **WHEN** a user submits an authentication or expense form
- **THEN** the submit control indicates a loading state and prevents duplicate submissions until the request settles

#### Scenario: Skeleton loading state on monthly expenses view
- **WHEN** the monthly expenses view (`/`) is loading transactions
- **THEN** the system renders layout-matched skeleton placeholders in the summary card, bucket cards, and transaction list with an accessible `status` announcement instead of `$0.00` or stale numbers

#### Scenario: Skeleton loading state on settings view
- **WHEN** the settings view (`/settings`) is loading initial settings data
- **THEN** the system renders a two-column skeleton matching the sidebar navigation and settings card with an accessible `status` announcement
