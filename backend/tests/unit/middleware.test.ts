import jwt from "jsonwebtoken";
import { userRepository } from "@features/users/user.repository.js";
import { ZodError, z } from "zod";
import { errorHandler } from "@middleware/errorHandler.js";
import { notFoundHandler } from "@middleware/notFoundHandler.js";
import { requireAdmin, requireAuth } from "@middleware/require-auth.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@config/jwt.js", () => ({
  jwtConfig: { accessSecret: "test-access-secret" },
}));

vi.mock("@features/users/user.repository.js", () => ({
  userRepository: {
    findById: vi.fn(),
  },
}));

vi.mock("jsonwebtoken", () => ({
  __esModule: true,
  default: {
    verify: vi.fn(),
  },
}));

function createMockResponse() {
  const response: any = {};

  response.status = vi.fn().mockReturnValue(response);
  response.json = vi.fn().mockReturnValue(response);

  return response;
}

describe("requireAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects missing bearer tokens", async () => {
    const req: any = { headers: {} };
    const res = createMockResponse();
    const next = vi.fn();

    await requireAuth(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      message: "Authentication required",
      statusCode: 401,
    }));
  });

  it("attaches auth metadata when the token is valid", async () => {
    vi.mocked(jwt.verify).mockReturnValue({
      sub: "user_1",
      kind: "access",
    } as never);
    vi.mocked(userRepository.findById).mockResolvedValue({
      id: "user_1",
      role: "platformAdmin",
    } as never);

    const req: any = {
      headers: { authorization: "Bearer token-value" },
    };
    const res = createMockResponse();
    const next = vi.fn();

    await requireAuth(req, res, next);

    expect(req.authUserId).toBe("user_1");
    expect(req.authUserRole).toBe("platformAdmin");
    expect(next).toHaveBeenCalledWith();
  });
});

describe("requireAdmin", () => {
  it("rejects non-admin users", () => {
    const req: any = { authUserRole: "user" };
    const res = createMockResponse();
    const next = vi.fn();

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      message: "Admin access required",
      statusCode: 403,
    }));
  });
});

describe("error handlers", () => {
  it("formats not found responses", () => {
    const req: any = {};
    const res = createMockResponse();
    const next = vi.fn();

    notFoundHandler(req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Route not found",
    });
  });

  it("maps Zod errors to validation responses", () => {
    const req: any = {};
    const res = createMockResponse();
    const next = vi.fn();
    const schema = z.object({
      email: z.string().email(),
    });
    const err = schema.safeParse({ email: "invalid" }).error as ZodError;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Validation failed",
      errors: [{ field: "email", message: "Invalid email" }],
    });
  });
});
