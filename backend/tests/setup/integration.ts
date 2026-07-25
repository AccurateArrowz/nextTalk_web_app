import mongoose from "mongoose";
import { env } from "@config/env.js";

beforeAll(async () => {
  if (!env.mongoUriTest && !env.mongoUri) {
    throw new Error("MONGO_URI_TEST or MONGO_URI is required for integration tests");
  }

  await mongoose.connect(env.mongoUriTest ?? env.mongoUri!);
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;

  await Promise.all(
    Object.values(collections).map(async (collection) => {
      await collection.deleteMany({});
    })
  );
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});
