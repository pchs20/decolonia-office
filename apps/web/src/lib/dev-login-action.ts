import { AuthError } from "next-auth";
import { isDevLoginEnabled } from "@/lib/dev-login";

type Env = Record<string, string | undefined>;

interface RunDevLoginDependencies {
  signIn: (provider: string, options: { redirectTo: string }) => Promise<unknown>;
  /** Next.js `redirect`: throws to interrupt the action. */
  redirect: (url: string) => never;
  env?: Env;
}

/**
 * Body of the "Dev login" server action. Does nothing unless dev login is enabled, and turns a denied
 * sign-in (e.g. a dev email that is not in ALLOWED_EMAILS) into the same access-denied banner a denied
 * Google account gets, instead of a server error.
 */
export async function runDevLogin({ signIn, redirect, env = process.env }: RunDevLoginDependencies): Promise<void> {
  if (!isDevLoginEnabled(env)) return;

  try {
    await signIn("dev-login", { redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=AccessDenied");
    throw error; // includes the redirect Auth.js throws after a successful sign-in
  }
}
