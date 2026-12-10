// next-auth is ESM-only; only the AuthError class is needed here.
jest.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {}
}));

import { AuthError } from "next-auth";
import { runDevLogin } from "@/lib/dev-login-action";

const developmentEnv = { NODE_ENV: "development", AUTH_DEV_LOGIN: "true" };

function setup(signInImpl: () => Promise<unknown> = async () => undefined) {
  const signIn = jest.fn(signInImpl);
  const redirect = jest.fn((url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
  return { signIn, redirect };
}

describe("runDevLogin", () => {
  test("signs in through the dev-login provider and sends the user to the app", async () => {
    const { signIn, redirect } = setup();

    await runDevLogin({ signIn, redirect, env: developmentEnv });

    expect(signIn).toHaveBeenCalledWith("dev-login", { redirectTo: "/" });
    expect(redirect).not.toHaveBeenCalled();
  });

  test("a denied sign-in (dev email not in ALLOWED_EMAILS) goes back to /login with the access-denied banner", async () => {
    const { signIn, redirect } = setup(async () => {
      throw new AuthError("AccessDenied");
    });

    await expect(runDevLogin({ signIn, redirect, env: developmentEnv })).rejects.toThrow("NEXT_REDIRECT:/login?error=AccessDenied");
  });

  test("other errors, including Next's redirect after a successful sign-in, are rethrown untouched", async () => {
    const success = new Error("NEXT_REDIRECT:/");
    const { signIn, redirect } = setup(async () => {
      throw success;
    });

    await expect(runDevLogin({ signIn, redirect, env: developmentEnv })).rejects.toBe(success);
    expect(redirect).not.toHaveBeenCalled();
  });

  test.each([
    ["production with the flag set", { NODE_ENV: "production", AUTH_DEV_LOGIN: "true" }],
    ["development with the flag unset", { NODE_ENV: "development" }],
    ["the test environment with the flag set", { NODE_ENV: "test", AUTH_DEV_LOGIN: "true" }]
  ])("does nothing in %s", async (_label, env) => {
    const { signIn, redirect } = setup();

    await runDevLogin({ signIn, redirect, env });

    expect(signIn).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
});
