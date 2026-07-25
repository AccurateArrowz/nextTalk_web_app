import request from "supertest";
import { createApp } from "../../src/app";
import { env } from "@config/env.js";

const app = createApp();

describe("auth integration", () => {
  const hasMongo = Boolean(env.mongoUriTest || env.mongoUri);

  it("registers a user, sets refresh cookie, and returns an access token", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      username: "alice",
      email: "alice@example.com",
      password: "password123",
      firstName: "Alice",
      lastName: "Ng"
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      message: "User registered successfully",
      data: {
        user: {
          username: "alice",
          email: "alice@example.com",
          role: "user"
        }
      }
    });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("nexttalk_refresh_token=")])
    );
  });

  (hasMongo ? it : it.skip)("logs in a registered user and returns a fresh token pair", async () => {
    await request(app).post("/api/v1/auth/register").send({
      username: "bob",
      email: "bob@example.com",
      password: "password123"
    });

    const response = await request(app).post("/api/v1/auth/login").send({
      email: "bob@example.com",
      password: "password123"
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Login successful",
      data: {
        user: {
          username: "bob",
          email: "bob@example.com"
        }
      }
    });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("nexttalk_refresh_token=")])
    );
  });
});
