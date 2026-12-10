# Local Dev Login

## Purpose
Defines the development-only sign-in that lets a developer run the app locally without Google OAuth credentials, and the guards that keep it out of production.

## Requirements

### Requirement: Dev login is enabled only in development with an explicit flag
The system SHALL register a development login sign-in method if and only if `NODE_ENV` is `development` and `AUTH_DEV_LOGIN` is exactly `true`. In every other situation the sign-in method SHALL NOT be registered, including any production build regardless of the value of `AUTH_DEV_LOGIN`.

#### Scenario: Development with the flag enabled
- **WHEN** the app runs with `NODE_ENV=development` and `AUTH_DEV_LOGIN=true`
- **THEN** the dev login sign-in method is available alongside Google

#### Scenario: Flag unset
- **WHEN** the app runs with `NODE_ENV=development` and `AUTH_DEV_LOGIN` unset or any value other than `true`
- **THEN** the dev login sign-in method is not registered and attempting to use it fails

#### Scenario: Production with the flag set
- **WHEN** the app runs with `NODE_ENV=production` and `AUTH_DEV_LOGIN=true`
- **THEN** the dev login sign-in method is not registered and attempting to use it fails

#### Scenario: Test environment
- **WHEN** `NODE_ENV` is `test` and `AUTH_DEV_LOGIN=true`
- **THEN** the dev login sign-in method is not registered

### Requirement: Dev login signs in a fixed local user without credentials
When enabled, the dev login SHALL establish a normal Auth.js session for a single fixed local user without asking for a password or contacting Google. The user's email SHALL be the value of `AUTH_DEV_LOGIN_EMAIL`, defaulting to `dev@localhost` when unset or blank.

#### Scenario: Sign in with the default email
- **WHEN** dev login is enabled, `AUTH_DEV_LOGIN_EMAIL` is unset and `dev@localhost` is in `ALLOWED_EMAILS`, and the user clicks the dev login button
- **THEN** a signed session cookie is set for `dev@localhost` and the user is redirected to `/`

#### Scenario: Sign in with a configured email
- **WHEN** dev login is enabled and `AUTH_DEV_LOGIN_EMAIL` is set to an email present in `ALLOWED_EMAILS`
- **THEN** the session is established for that email

#### Scenario: No credentials are collected
- **WHEN** the user triggers dev login
- **THEN** no password, token or other credential is requested, read or stored

### Requirement: Dev login respects the allowlist and middleware
Dev login SHALL NOT bypass authorization. The sign-in SHALL pass through the same allowlist check as Google sign-in, and `middleware.ts` SHALL keep enforcing authentication on every route exactly as before.

#### Scenario: Dev email not on the allowlist
- **WHEN** dev login is enabled but the dev user's email is not in `ALLOWED_EMAILS`
- **THEN** sign-in is denied, no session is established and the user remains on `/login` with the access-denied indicator

#### Scenario: Protected routes still require a session
- **WHEN** dev login is enabled and a request without a session reaches a protected route
- **THEN** the middleware still redirects web routes to `/login` and returns HTTP 401 for API routes

### Requirement: Login page shows the dev login button only when enabled
The `/login` page SHALL render a clearly labelled "Dev login (local only)" button, in addition to the Google button, only when dev login is enabled. When disabled, the page SHALL render only the Google button and SHALL NOT expose any dev login action.

#### Scenario: Enabled
- **WHEN** dev login is enabled and a user opens `/login`
- **THEN** both the Google button and a visibly distinct "Dev login (local only)" button are shown, in the active UI language

#### Scenario: Disabled
- **WHEN** dev login is not enabled and a user opens `/login`
- **THEN** only the Google sign-in button is shown and the page contains no dev login control

### Requirement: Dev login is visible in logs and documented as local-only
When enabled, the system SHALL log a warning at startup stating that dev login is active. The README and `apps/web/.env.example` SHALL describe the variables, state that they are for local development only, and state that the dev email must be in `ALLOWED_EMAILS`.

#### Scenario: Warning when active
- **WHEN** the app starts with dev login enabled
- **THEN** a warning that dev login is active is written to the server log without printing any secret

#### Scenario: Documentation present
- **WHEN** a developer reads the README Authentication section or `apps/web/.env.example`
- **THEN** they find `AUTH_DEV_LOGIN` and `AUTH_DEV_LOGIN_EMAIL` documented as local-only, with the `ALLOWED_EMAILS` requirement
