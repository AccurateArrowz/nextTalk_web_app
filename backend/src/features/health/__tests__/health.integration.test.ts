import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";

describe("Health Routes (integration)", () => {
  describe("GET /health", () => {
    it("should return health status without authentication", async () => {
      const res = await request(app).get("/api/v1/health");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe("success");
      expect(res.body.data.service).toBe("nexttalk-backend");
      expect(res.body.data.uptime).toBeGreaterThan(0);
      expect(res.body.data.timestamp).toBeDefined();
    });

    it("should return valid ISO timestamp", async () => {
      const res = await request(app).get("/api/v1/health");

      expect(res.status).toBe(200);
      const timestamp = new Date(res.body.data.timestamp);
      expect(timestamp.getTime()).toBeGreaterThan(0);
    });
  });
});
