import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";
import { env } from "@config/env.js";

/**
 * Global integration-test lifecycle: connect once to a real MongoDB
 * instance before the suite runs, wipe all collections after every test
 * (so tests never leak state into each other), and disconnect at the end.
 *
 * Unit tests that never touch Mongoose are unaffected by this — connecting
 * is cheap and idempotent, and `afterEach` clearing zero collections is a
 * no-op.
 */

function assertSafeTestDatabase(uri: string | undefined): asserts uri is string {
  if (!uri) {
    throw new Error(
      "MONGO_URI_TEST is not set. Point it at a local/disposable MongoDB database before running tests."
    );
  }

  // Guard rail: never let the test suite connect to (and subsequently wipe)
  // anything that isn't obviously a dedicated test database.
  if (!/test/i.test(uri)) {
    throw new Error(
      `Refusing to run tests against "${uri}" — the database name must contain "test" to avoid accidentally wiping real data.`
    );
  }
}

beforeAll(async () => {
  assertSafeTestDatabase(env.mongoUri);
  await mongoose.connect(env.mongoUri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
