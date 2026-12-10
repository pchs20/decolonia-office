## 1. Guard and provider

- [x] 1.1 Add `src/lib/dev-login.ts` with `isDevLoginEnabled(env)` (strict `NODE_ENV === "development"` and `AUTH_DEV_LOGIN === "true"`) and `getDevLoginEmail(env)` (default `dev@localhost`)
- [x] 1.2 Add `src/lib/auth-providers.ts` with `buildAuthProviders(env)` returning Google plus the `dev-login` Credentials provider only when the guard passes; `authorize()` re-checks the guard and returns the fixed local user
- [x] 1.3 Use `buildAuthProviders` in `src/auth.ts` and log a single startup warning when dev login is active; keep the `signIn` allowlist callback and middleware unchanged

## 2. Login page

- [x] 2.1 Add `login.devLogin` labels to the es/ca/en message files
- [x] 2.2 In `app/login/page.tsx`, define the `signIn("dev-login")` server action only when the guard passes (re-checking it inside the action) and pass it to `LoginForm` as optional `devLoginAction`
- [x] 2.3 In `LoginForm`, render a distinct "Dev login (local only)" button only when `devLoginAction` is provided

## 3. Tests

- [x] 3.1 Unit tests for `isDevLoginEnabled` and `getDevLoginEmail` covering development+flag, flag unset, production+flag, test+flag and non-exact flag values (`"1"`, `"TRUE"`, empty)
- [x] 3.2 Tests for `buildAuthProviders` proving the provider ids per case (Google only in production even with the flag; Google plus `dev-login` only in development with the flag) and that `authorize()` returns the configured email and refuses when the guard fails
- [x] 3.3 Unit-test the dev login server action body (`runDevLogin`: signs in, turns an access denial into the `/login?error=AccessDenied` redirect, rethrows other errors, does nothing when disabled) and the once-only startup warning; the rendered button itself is confirmed in the browser during task 5.3, because Jest here does not transform TSX and changing the shared Jest config would conflict with the `pdf-page-layout` change
- [x] 3.4 Confirm the existing middleware and allowlist tests still pass unchanged

## 4. Docs and config

- [x] 4.1 Add `AUTH_DEV_LOGIN` and `AUTH_DEV_LOGIN_EMAIL` to `apps/web/.env.example`, commented as local-only
- [x] 4.2 Document dev login in the README Authentication section: how to enable it, that the email must be in `ALLOWED_EMAILS`, that it is unavailable in production and `next start`, and that Drive backup needs real Google login

## 5. Verification

- [x] 5.1 Run `pnpm test`, the type check (filtering stale `.next/types` errors) and `pnpm build`
- [x] 5.2 Run `openspec validate add-local-dev-login`
- [x] 5.3 From this worktree, start a dev server on port 3100 and verify in the browser: Dev login works with the flag and allowlisted email, is denied for a non-allowlisted email, and the login page shows only Google without the flag
