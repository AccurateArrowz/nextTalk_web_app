import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: "node",
    // Provide safe defaults for required env vars so the suite runs
    // out-of-the-box against a local MongoDB, without depending on the
    // (gitignored) developer .env file. Real values — e.g. from CI
    // secrets or a shell export — always take precedence.
    env: {
      NODE_ENV: "test",
      JWT_SECRET: process.env.JWT_SECRET ?? "test-jwt-secret-do-not-use-in-production",
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret-do-not-use-in-production",
      CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
      MONGO_URI_TEST: process.env.MONGO_URI_TEST ?? "mongodb://127.0.0.1:27017/nexttalk_test"
    },
    setupFiles: ["./src/__tests__/setup.ts"],
    // Integration tests share one real MongoDB instance and clear all
    // collections between tests, so test files must not run concurrently
    // against it (that would let one file's cleanup wipe another file's
    // in-flight fixtures). Unit tests are unaffected — they don't touch Mongo.
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 20000,
    include: ["src/**/__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/__tests__/**",
        "src/server.ts",
        "src/**/*.types.ts",
        "src/**/*.d.ts"
      ],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 70
      }
    }
  }
});
