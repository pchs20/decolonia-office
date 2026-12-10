## ADDED Requirements

### Requirement: Production exposes Google as the only sign-in method
In production builds (`NODE_ENV=production`) the system SHALL register Google OAuth as the only sign-in method. No development-only or alternative sign-in method SHALL be registered or reachable, regardless of any environment variable.

#### Scenario: Production provider list
- **WHEN** the app runs with `NODE_ENV=production`, including when `AUTH_DEV_LOGIN=true` is set
- **THEN** the only registered Auth.js sign-in provider is Google

#### Scenario: Production login page
- **WHEN** a user opens `/login` in a production build
- **THEN** the page shows only the Google sign-in button
