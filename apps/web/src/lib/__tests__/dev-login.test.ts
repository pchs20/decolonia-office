import { DEFAULT_DEV_LOGIN_EMAIL, getDevLoginEmail, isDevLoginEnabled, warnIfDevLoginEnabled } from "@/lib/dev-login";

describe("isDevLoginEnabled", () => {
  test("is enabled only in development with AUTH_DEV_LOGIN=true", () => {
    expect(isDevLoginEnabled({ NODE_ENV: "development", AUTH_DEV_LOGIN: "true" })).toBe(true);
  });

  test("is disabled in production even when the flag is set", () => {
    expect(isDevLoginEnabled({ NODE_ENV: "production", AUTH_DEV_LOGIN: "true" })).toBe(false);
  });

  test("is disabled in the test environment even when the flag is set", () => {
    expect(isDevLoginEnabled({ NODE_ENV: "test", AUTH_DEV_LOGIN: "true" })).toBe(false);
  });

  test("is disabled when NODE_ENV is missing", () => {
    expect(isDevLoginEnabled({ AUTH_DEV_LOGIN: "true" })).toBe(false);
  });

  test("is disabled when the flag is unset", () => {
    expect(isDevLoginEnabled({ NODE_ENV: "development" })).toBe(false);
  });

  test.each(["", "1", "yes", "TRUE", "True", " true", "true ", "false"])(
    "is disabled for the non-exact flag value %j",
    flag => {
      expect(isDevLoginEnabled({ NODE_ENV: "development", AUTH_DEV_LOGIN: flag })).toBe(false);
    }
  );
});

describe("getDevLoginEmail", () => {
  test("defaults to dev@localhost", () => {
    expect(getDevLoginEmail({})).toBe(DEFAULT_DEV_LOGIN_EMAIL);
    expect(DEFAULT_DEV_LOGIN_EMAIL).toBe("dev@localhost");
  });

  test("uses AUTH_DEV_LOGIN_EMAIL, trimmed", () => {
    expect(getDevLoginEmail({ AUTH_DEV_LOGIN_EMAIL: "  me@example.com " })).toBe("me@example.com");
  });

  test("falls back to the default when blank", () => {
    expect(getDevLoginEmail({ AUTH_DEV_LOGIN_EMAIL: "   " })).toBe("dev@localhost");
  });
});

describe("warnIfDevLoginEnabled", () => {
  beforeEach(() => {
    delete (globalThis as Record<string, unknown>).__decoloniaDevLoginWarned;
  });

  test("logs a warning once, however many times it is called", () => {
    const log = jest.fn();
    const env = { NODE_ENV: "development", AUTH_DEV_LOGIN: "true" };

    warnIfDevLoginEnabled(env, log);
    warnIfDevLoginEnabled(env, log);

    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain("DEV LOGIN is enabled");
  });

  test.each([
    ["production with the flag set", { NODE_ENV: "production", AUTH_DEV_LOGIN: "true" }],
    ["the flag unset", { NODE_ENV: "development" }]
  ])("does not log in %s", (_label, env) => {
    const log = jest.fn();

    warnIfDevLoginEnabled(env, log);

    expect(log).not.toHaveBeenCalled();
  });
});
