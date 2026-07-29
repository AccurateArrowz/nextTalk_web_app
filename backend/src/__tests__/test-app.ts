import { createApp } from "../app.js";

/**
 * Shared Express app instance for Supertest requests. `createApp()` builds a
 * fresh app with no side effects (it doesn't connect to Mongo or start a
 * socket server), so it's safe to reuse across every integration test file.
 */
export const app = createApp();
