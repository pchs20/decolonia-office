/**
 * Local-only "dev login" guard. Dev login exists only when the app runs in development AND the
 * developer opted in explicitly. Anything else (production, test, flag unset or not exactly "true")
 * keeps it off. Deliberately strict: no truthy parsing.
 */
type DevLoginEnv = Record<string, string | undefined>;

export const DEFAULT_DEV_LOGIN_EMAIL = "dev@localhost";

export function isDevLoginEnabled(env: DevLoginEnv = process.env): boolean {
  return env.NODE_ENV === "development" && env.AUTH_DEV_LOGIN === "true";
}

export function getDevLoginEmail(env: DevLoginEnv = process.env): string {
  const configured = env.AUTH_DEV_LOGIN_EMAIL?.trim();
  return configured ? configured : DEFAULT_DEV_LOGIN_EMAIL;
}

const WARNED_FLAG = "__decoloniaDevLoginWarned";

/**
 * Logs that dev login is active, at most once per JavaScript runtime. The server and the edge middleware
 * runtime each load the auth module, so each may log once.
 */
export function warnIfDevLoginEnabled(env: DevLoginEnv = process.env, log: (message: string) => void = console.warn): void {
  const scope = globalThis as Record<string, unknown>;
  if (!isDevLoginEnabled(env) || scope[WARNED_FLAG]) return;
  scope[WARNED_FLAG] = true;
  log("[auth] DEV LOGIN is enabled: local development only. It is never available in production.");
}
