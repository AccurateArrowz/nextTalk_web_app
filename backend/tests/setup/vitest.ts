import { afterAll, beforeAll, beforeEach, expect, vi } from "vitest";

vi.mock("jsonwebtoken", () => ({
  __esModule: true,
  default: {
    verify: vi.fn(),
  },
}));

export { afterAll, beforeAll, beforeEach, expect, vi };
