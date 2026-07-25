import mongoose from "mongoose";
import { env } from "@config/env.js";

let mongoConnected = false;

beforeAll(async () => {
  if (!env.mongoUriTest && !env.mongoUri) {
    return;
  }

  await mongoose.connect(env.mongoUriTest ?? env.mongoUri!);
  mongoConnected = true;
});

beforeEach(async () => {
  if (!mongoConnected) {
    return;
  }

  const collections = mongoose.connection.collections;

  await Promise.all(
    Object.values(collections).map(async (collection) => {
      await collection.deleteMany({});
    })
  );
});

afterAll(async () => {
  if (!mongoConnected || mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});
