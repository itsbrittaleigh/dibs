# user-auth Specification

## Purpose

Provides secure user authentication, session management, protected route gating, and per-user data isolation for the personal expense tracker.

## Requirements

### Requirement: Email and password registration and sign-in
The system SHALL allow users to create an account and sign in using an email address and password.

#### Scenario: Successful sign-up with email and password
- **WHEN** an unauthenticated user submits a valid email address and password on the sign-up form
- **THEN** the system creates the user account and either establishes an authenticated session or prompts for email verification per provider configuration

#### Scenario: Successful sign-in with email and password
- **WHEN** a registered user submits matching email and password credentials on the sign-in form
- **THEN** the system establishes an authenticated session and redirects the user to the protected expense workspace

#### Scenario: Invalid credentials rejected
- **WHEN** a user submits an incorrect password or unknown email address
- **THEN** the system displays an authentication error message and does not establish a session

### Requirement: Google OAuth sign-in
The system SHALL allow users to authenticate using their Google account via OAuth.

#### Scenario: Initiate Google OAuth sign-in
- **WHEN** an unauthenticated user selects the "Continue with Google" action
- **THEN** the system redirects the user to Google's OAuth consent flow and returns to the application callback URL upon completion

#### Scenario: Completed Google OAuth callback
- **WHEN** the user returns to the application with a valid OAuth callback response
- **THEN** the system establishes an authenticated session and navigates to the protected expense workspace

### Requirement: Session persistence and sign-out
The system SHALL persist the authenticated session across browser reloads and allow the user to sign out.

#### Scenario: Session restored on reload
- **WHEN** an authenticated user reloads the browser
- **THEN** the system restores the active session without requiring re-authentication

#### Scenario: User signs out
- **WHEN** an authenticated user triggers the sign-out action
- **THEN** the system clears the active session and redirects the user to the sign-in view

### Requirement: Protected route gating
The system SHALL restrict access to expense-tracking views to authenticated users.

#### Scenario: Unauthenticated access redirected
- **WHEN** an unauthenticated user navigates to a protected application route
- **THEN** the system redirects the user to the sign-in view

#### Scenario: Authenticated access to sign-in route redirected
- **WHEN** an authenticated user navigates to the sign-in or sign-up view
- **THEN** the system redirects the user to the protected expense workspace

### Requirement: Per-user data isolation
The system SHALL enforce database-level access controls so each authenticated user can read and mutate only their own records.

#### Scenario: User queries or mutates own records
- **WHEN** an authenticated user reads, inserts, updates, or deletes a record owned by their user identity
- **THEN** the database permits the operation

#### Scenario: Cross-user access denied
- **WHEN** an authenticated user attempts to read, insert, update, or delete a record belonging to another user identity
- **THEN** the database rejects or excludes the operation
