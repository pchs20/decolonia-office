## Why

Every page and API route is behind Google OAuth, so running the app locally requires owning the project's Google OAuth client credentials. A developer without them (or an AI assistant that needs to check a change in a browser) cannot sign in at all, and the only workaround found so far is to edit `middleware.ts` to skip authentication. That workaround disables the app's only access control, which protects client and billing data, and is one forgotten revert away from being committed or shipped.

## What Changes

- Add an opt-in, local-only "Dev login": when the app runs with `NODE_ENV=development` **and** `AUTH_DEV_LOGIN=true`, Auth.js registers one extra Credentials provider that signs in a fixed local user without a password prompt.
- The local user's email comes from `AUTH_DEV_LOGIN_EMAIL` (default `dev@localhost`) and must be listed in `ALLOWED_EMAILS`; the existing allowlist check and `middleware.ts` run unchanged.
- The `/login` page shows a clearly labelled "Dev login (local only)" button only when the provider is enabled; otherwise it shows only the Google button, exactly as today.
- The provider cannot be enabled in production builds, even if `AUTH_DEV_LOGIN=true` is set there. This is enforced in code and proven by tests.
- Document the feature in the README Authentication section and add the variables, commented as local-only, to `apps/web/.env.example`.
- No change to Google OAuth, session format, middleware, API behavior or the database.

## Capabilities

### New Capabilities
- `local-dev-login`: development-only sign-in that works without Google credentials, with the guards that keep it out of production.

### Modified Capabilities
- `google-auth`: adds a requirement that production builds expose Google OAuth as the only sign-in method, so the dev login can never widen production access.

## Impact

- Code: `apps/web/src/auth.ts` (conditional provider), a small new helper module for the enable/disable decision, `apps/web/app/login/page.tsx` and `apps/web/src/presentation/components/LoginForm.tsx` (conditional button), login labels in the es/ca/en message files.
- Tests: new unit tests for the enable guard and provider list, plus a login form test.
- Docs/config: `README.md` Authentication section, `apps/web/.env.example`.
- Dependencies: none (the Credentials provider ships with `next-auth`).
- Security: introduces a second sign-in path that exists only in `NODE_ENV=development` with an explicit flag; no secrets are stored or logged. Does not revise ADR-0004 (see design).
