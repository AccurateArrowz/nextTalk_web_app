import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@config": `${rootDir}/src/config`,
      "@features": `${rootDir}/src/features`,
      "@middleware": `${rootDir}/src/middleware`,
      "@routes": `${rootDir}/src/routes`,
      "@utils": `${rootDir}/src/utils`,
      "@": `${rootDir}/src`,
    },
  },
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./tests/setup/test-env.ts", "./tests/setup/vitest.ts"],
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    testTimeout: 15000,
    coverage: {
      reporter: ["text", "lcov"],
      reportsDirectory: "coverage"
    }
  }
});
