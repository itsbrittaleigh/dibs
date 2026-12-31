# responsive-shell Specification

## Purpose

Ensures the browser-based expense tracker adapts cleanly across mobile, tablet, and desktop viewports and modern browsers with accessible navigation and forms.

## Requirements

### Requirement: Responsive cross-device layout
The system SHALL render all authentication, expense-tracking, and settings views without horizontal overflow or clipped controls across mobile, tablet, and desktop viewport widths.

#### Scenario: Viewing on a mobile viewport
- **WHEN** a user opens the application on a narrow mobile viewport (e.g., 375px wide)
- **THEN** navigation, expense lists, settings sections, and forms stack or adapt into mobile-friendly controls with readable typography and tap-friendly targets

#### Scenario: Viewing on a desktop viewport
- **WHEN** a user opens the application on a wide desktop viewport (e.g., 1280px wide)
- **THEN** the layout uses available horizontal space with a structured navigation shell and centered or multi-column content regions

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

### Requirement: Top-level application navigation
The system SHALL provide top-level navigation in the application shell with the `dibs` brand linking to `/` and a Settings gear icon linking to `/settings` in the top right of the header, indicating the active route for authenticated users.

#### Scenario: Navigating from Monthly to Settings
- **WHEN** an authenticated user on `/` selects the Settings gear icon in the top-right header
- **THEN** the system navigates to `/settings` and marks the Settings control as active

#### Scenario: Navigating from Settings to Monthly
- **WHEN** an authenticated user on `/settings` selects the `dibs` brand link in the header
- **THEN** the system navigates to `/`

### Requirement: Top-right user area menu
The system SHALL display a user area control to the right of the Settings gear icon showing the authenticated user's profile image (or a fallback user icon when unavailable), which opens an accessible menu containing the user's account info and a `Sign out` action.

#### Scenario: Opening the user menu and signing out
- **WHEN** an authenticated user activates the user avatar/icon button in the top-right header
- **THEN** the system opens a menu displaying the user's email and a `Sign out` action that signs the user out when selected

#### Scenario: Fallback when profile image is unavailable
- **WHEN** an authenticated user has no profile image URL or the image fails to load
- **THEN** the user area trigger displays a user icon instead of a broken image
