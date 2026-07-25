import request from "supertest";
import { createApp } from "../../src/app.js";

const app = createApp();

describe("health integration", () => {
  it("returns the public health payload", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: "ok"
      }
    });
    expect(response.body.data.uptime).toEqual(expect.any(Number));
  });

  it("returns the api health route", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        success: true
      })
    );
  });
});
