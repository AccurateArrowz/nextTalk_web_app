/** @type {import('jest').Config} */
const sharedProjectConfig = {
  preset: "ts-jest",
  testEnvironment: "node",
  testRunner: "jest-circus/runner",
  moduleNameMapper: {
    "^@config/(.*)\\.js$": "<rootDir>/src/config/$1",
    "^@features/(.*)\\.js$": "<rootDir>/src/features/$1",
    "^@middleware/(.*)\\.js$": "<rootDir>/src/middleware/$1",
    "^@routes/(.*)\\.js$": "<rootDir>/src/routes/$1",
    "^@utils/(.*)\\.js$": "<rootDir>/src/utils/$1",
    "^@/(.*)\\.js$": "<rootDir>/src/$1",
    "^@config/(.*)$": "<rootDir>/src/config/$1",
    "^@features/(.*)$": "<rootDir>/src/features/$1",
    "^@middleware/(.*)$": "<rootDir>/src/middleware/$1",
    "^@routes/(.*)$": "<rootDir>/src/routes/$1",
    "^@utils/(.*)$": "<rootDir>/src/utils/$1",
    "^@/(.*)$": "<rootDir>/src/$1"
  },
  setupFiles: ["<rootDir>/tests/setup/test-env.ts"],
  coverageReporters: ["text", "lcov"]
};

export default {
  projects: [
    {
      displayName: "unit",
      ...sharedProjectConfig,
      testMatch: ["<rootDir>/tests/unit/**/*.test.ts"],
      collectCoverageFrom: [
        "src/**/*.ts",
        "!src/**/*.d.ts",
        "!src/server.ts",
        "!src/app.ts",
        "!src/routes/index.ts",
        "!src/config/**"
      ],
      coverageDirectory: "coverage/unit"
    },
    {
      displayName: "integration",
      ...sharedProjectConfig,
      setupFilesAfterEnv: ["<rootDir>/tests/setup/integration.ts"],
      testMatch: ["<rootDir>/tests/integration/**/*.test.ts"],
      coverageDirectory: "coverage/integration"
    }
  ]
};
