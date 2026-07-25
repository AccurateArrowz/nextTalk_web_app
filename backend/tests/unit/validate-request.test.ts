import { vi } from "vitest";
import { z } from "zod";
import { validateBody } from "@middleware/validate-request.js";

function createMockResponse() {
  const response: any = {};

  response.status = vi.fn().mockReturnValue(response);
  response.json = vi.fn().mockReturnValue(response);

  return response;
}

describe("validateBody", () => {
  it("parses and replaces the request body when validation succeeds", () => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
    });

    const middleware = validateBody(schema);
    const req: any = {
      body: {
        email: "alice@example.com",
        password: "password123",
      },
    };
    const res = createMockResponse();
    const next = vi.fn();

    middleware(req, res, next);

    expect(req.body).toEqual({
      email: "alice@example.com",
      password: "password123",
    });
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns field-level validation errors when validation fails", () => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
    });

    const middleware = validateBody(schema);
    const req: any = {
      body: {
        email: "not-an-email",
        password: "short",
      },
    };
    const res = createMockResponse();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Validation failed",
      errors: [
        { field: "email", message: "Invalid email" },
        { field: "password", message: "String must contain at least 8 character(s)" },
      ],
    });
  });
});
