// next-auth providers are ESM-only; replace them with markers so this test exercises only our selection logic.
jest.mock("next-auth/providers/google", () => ({
  __esModule: true,
  default: jest.fn(() => ({ id: "google", type: "oidc" }))
}));
jest.mock("next-auth/providers/credentials", () => ({
  __esModule: true,
  default: jest.fn((options: { id: string; authorize: () => unknown }) => ({ ...options, type: "credentials" }))
}));

import { DEV_LOGIN_PROVIDER_ID, buildAuthProviders } from "@/lib/auth-providers";

type TestProvider = { id: string; authorize?: () => unknown };

const ids = (env: Record<string, string | undefined>) =>
  (buildAuthProviders(env) as unknown as TestProvider[]).map(provider => provider.id);

describe("buildAuthProviders", () => {
  test("registers only Google in production, even with AUTH_DEV_LOGIN=true", () => {
    expect(ids({ NODE_ENV: "production", AUTH_DEV_LOGIN: "true" })).toEqual(["google"]);
  });

  test("registers only Google in production without the flag", () => {
    expect(ids({ NODE_ENV: "production" })).toEqual(["google"]);
  });

  test("registers only Google in development when the flag is unset", () => {
    expect(ids({ NODE_ENV: "development" })).toEqual(["google"]);
  });

  test("registers only Google in the test environment even with the flag", () => {
    expect(ids({ NODE_ENV: "test", AUTH_DEV_LOGIN: "true" })).toEqual(["google"]);
  });

  test("registers only Google for a non-exact flag value", () => {
    expect(ids({ NODE_ENV: "development", AUTH_DEV_LOGIN: "1" })).toEqual(["google"]);
  });

  test("adds the dev login provider in development with AUTH_DEV_LOGIN=true", () => {
    expect(ids({ NODE_ENV: "development", AUTH_DEV_LOGIN: "true" })).toEqual(["google", DEV_LOGIN_PROVIDER_ID]);
  });

  test("the dev provider signs in the configured email without credentials", () => {
    const env = { NODE_ENV: "development", AUTH_DEV_LOGIN: "true", AUTH_DEV_LOGIN_EMAIL: "me@example.com" };
    const dev = (buildAuthProviders(env) as unknown as TestProvider[]).find(p => p.id === DEV_LOGIN_PROVIDER_ID)!;

    expect(dev.authorize!()).toEqual({ id: "dev-local-user", name: "Local developer", email: "me@example.com" });
  });

  test("the dev provider defaults to dev@localhost", () => {
    const env = { NODE_ENV: "development", AUTH_DEV_LOGIN: "true" };
    const dev = (buildAuthProviders(env) as unknown as TestProvider[]).find(p => p.id === DEV_LOGIN_PROVIDER_ID)!;

    expect(dev.authorize!()).toMatchObject({ email: "dev@localhost" });
  });

  test("the dev provider refuses to authorize if the environment stops allowing it", () => {
    const env: Record<string, string | undefined> = { NODE_ENV: "development", AUTH_DEV_LOGIN: "true" };
    const dev = (buildAuthProviders(env) as unknown as TestProvider[]).find(p => p.id === DEV_LOGIN_PROVIDER_ID)!;

    env.NODE_ENV = "production";

    expect(dev.authorize!()).toBeNull();
  });
});
