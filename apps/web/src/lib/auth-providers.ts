import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";
import { getDevLoginEmail, isDevLoginEnabled } from "@/lib/dev-login";

export const DEV_LOGIN_PROVIDER_ID = "dev-login";

type ProviderEnv = Record<string, string | undefined>;

/**
 * Providers registered with Auth.js. Google is always present; the local dev login is added only when
 * `isDevLoginEnabled` allows it, so a production build can never include it.
 */
export function buildAuthProviders(env: ProviderEnv = process.env): Provider[] {
  const providers: Provider[] = [
    Google({
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          scope: "openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets"
        }
      }
    })
  ];

  if (isDevLoginEnabled(env)) {
    providers.push(
      Credentials({
        id: DEV_LOGIN_PROVIDER_ID,
        name: "Dev login (local only)",
        credentials: {},
        // The allowlist (`signIn` callback in auth.ts) still applies to this user.
        authorize: () => {
          if (!isDevLoginEnabled(env)) return null;
          return { id: "dev-local-user", name: "Local developer", email: getDevLoginEmail(env) };
        }
      })
    );
  }

  return providers;
}
