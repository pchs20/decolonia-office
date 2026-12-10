## Context

All routes are protected by `apps/web/middleware.ts`, which wraps Auth.js' `auth()`. `apps/web/src/auth.ts` configures `NextAuth` with a single Google provider, a `signIn` callback that checks the sign-in email against `ALLOWED_EMAILS` (`src/lib/allowed-emails.ts`), and `jwt`/`session` callbacks that keep Google tokens server-side (JWT cookie sessions, no database table). `app/login/page.tsx` renders `LoginForm` with a server action that calls `signIn("google")`.

Running locally therefore needs the Google OAuth client id/secret. Developers (and AI assistants checking a change in a browser) who do not have them are blocked, and the only workaround so far is editing the middleware to skip authentication, which removes the app's only access control.

In-force ADRs: 0001 (monorepo stack), 0002 (layer boundaries), 0003 (commercial documents), 0004 (Auth.js + Google, JWT cookie, email allowlist, single middleware chokepoint), 0005 (non-unique identifiers). Only 0004 is relevant.

## Goals / Non-Goals

**Goals:**
- Sign in locally without Google credentials, through the real Auth.js session path, `ALLOWED_EMAILS` check and middleware.
- Make it structurally impossible to enable in production, with tests proving it.
- Make it obvious when it is active (labelled button, startup warning).

**Non-Goals:**
- Changing production authentication, the session format, the middleware or the allowlist.
- Multiple dev users, roles, or password-based local accounts.
- Giving the dev session Google Drive tokens (Drive backup keeps reporting that Drive authorization is required).
- Supporting dev login in `next start` / production-mode local builds.

## Decisions

### 1. Dev-only Credentials provider, not a middleware bypass
Register an Auth.js Credentials provider (`id: "dev-login"`, no credential fields) whose `authorize()` returns a fixed user `{ id, name: "Local developer", email }`. The session is a normal signed JWT cookie, so `middleware.ts` is untouched and still enforces authentication, and the `signIn` callback still enforces `ALLOWED_EMAILS` because Auth.js runs it for every provider.

Alternatives considered:
- *Skip auth in `middleware.ts` when a flag is set*: disables the only access control, bypasses the allowlist and the real session path, and a mistake exposes all data. Rejected.
- *A separate dev `auth.ts` swapped in by bundler alias*: more moving parts and divergence between dev and prod code paths. Rejected.
- *Hand-minting a session cookie with a script*: manual, secret-handling, not usable by a browser-driving assistant. Rejected.

### 2. One pure guard function decides everything
`isDevLoginEnabled(env = process.env)` in a small module (`src/lib/dev-login.ts`) returns `env.NODE_ENV === "development" && env.AUTH_DEV_LOGIN === "true"` (strict equality: no truthy parsing, no "1"/"yes"). `getDevLoginEmail(env)` returns `env.AUTH_DEV_LOGIN_EMAIL` trimmed, defaulting to `dev@localhost` when unset or blank. The module has no dependencies, so it is trivially unit-testable.

The guard is evaluated in three places, each independent: provider registration in `auth.ts`, the login page (to render the button and define the server action), and inside `authorize()` and the server action again (defense in depth). Next.js inlines `process.env.NODE_ENV` at build time, and Vercel and `next build`/`next start` always run with `NODE_ENV=production`, so a production artifact cannot satisfy the guard.

### 3. Provider list is built by a testable function
`buildAuthProviders(env)` (in `src/lib/auth-providers.ts`) returns `[Google(...)]` plus the dev provider only when the guard passes; `auth.ts` calls it. Tests mock `next-auth/providers/*` (they are ESM and not transformed by Jest) and assert the provider ids for development+flag, development without flag, production+flag, test+flag, and flag values like `"1"`, `"TRUE"`, `""`.

### 4. Login page decides on the server
`app/login/page.tsx` computes `isDevLoginEnabled()`; only when true does it define a server action and pass it to `LoginForm` as an optional `devLoginAction`. The action body is the plain function `runDevLogin` (`src/lib/dev-login-action.ts`) so it can be unit-tested: it re-checks the guard, calls `signIn("dev-login", { redirectTo: "/" })`, and converts an Auth.js `AuthError` (a dev email that is not allowlisted) into a redirect to `/login?error=AccessDenied`, the same banner a denied Google account gets. When disabled the action does not exist in the rendered tree, so no dev control is exposed. `LoginForm` renders a visually distinct (amber, dashed) button labelled "Dev login (local only)", localized via new `login.devLogin` keys in the es/ca/en message files.

### 5. Visibility
When the provider is registered, `auth.ts` calls `warnIfDevLoginEnabled()`, which logs one `console.warn` ("DEV LOGIN is enabled ... local development only") per JavaScript runtime (the Node server and the edge middleware runtime each load the module, so the dev log can show it twice). No secret is printed.

### 6. ADR-0004 is not revised
ADR-0004's decision (Auth.js v5, JWT cookie sessions, email allowlist, single middleware chokepoint, Google as the production identity provider) is unchanged. This change adds a development-only provider that cannot exist in production, keeps the allowlist and middleware path intact, and adds a `google-auth` requirement that production exposes only Google. So no new or superseding ADR is created. The ADR's "Google is the sole identity provider" consequence continues to hold for production.

## Risks / Trade-offs

- [A production deployment is misconfigured with `NODE_ENV=development`] → Vercel and `next build` set `NODE_ENV=production` and the flag is additionally required; the guard is strict equality and covered by tests. Documented as local-only.
- [Dev user email accidentally added to production `ALLOWED_EMAILS`] → Harmless without the provider (no way to authenticate as that email in production); documentation says to use a dev-only value locally.
- [Dev session has no Google tokens] → Drive backup reports that authorization is required; acceptable for local UI/PDF checks and called out in the README.
- [Edge middleware bundle imports `auth.ts`, so provider code ships there] → The provider is only registered when the guard passes; the bundle size impact is negligible.
- [Someone relies on `next start` locally] → Dev login is intentionally unavailable there; documented.

## Migration Plan

No data or API migration. Deploy as a normal change; production behavior is unchanged. Rollback is reverting the commit. Local developers opt in by setting `AUTH_DEV_LOGIN=true` and adding the dev email to `ALLOWED_EMAILS`.

## Open Questions

- None blocking. The default dev email `dev@localhost` is a convention; developers may override it with `AUTH_DEV_LOGIN_EMAIL`.
