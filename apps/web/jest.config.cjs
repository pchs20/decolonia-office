const swcBase = { target: "es2022" };

module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/__tests__/**/*.test.ts"],
  setupFiles: ["<rootDir>/jest.setup.cjs"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1"
  },
  // @react-pdf/* and several of its dependencies ship ESM only: let SWC convert node_modules to CommonJS for Jest.
  transformIgnorePatterns: [],
  transform: {
    // PDF components use `@jsxImportSource .` (see presentation/components/pdf/jsx-runtime.ts)
    "^.+\\.tsx$": [
      "@swc/jest",
      {
        jsc: {
          ...swcBase,
          parser: { syntax: "typescript", tsx: true },
          transform: { react: { runtime: "automatic" } }
        }
      }
    ],
    "^.+\\.(t|j)s$": [
      "@swc/jest",
      {
        jsc: {
          ...swcBase,
          parser: { syntax: "typescript", tsx: false }
        }
      }
    ]
  }
};
