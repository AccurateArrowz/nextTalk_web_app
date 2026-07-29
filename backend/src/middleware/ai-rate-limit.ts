import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";

/**
 * Basic per-user rate limit for AI routes, to bound cost/abuse against the
 * upstream provider. Applied after `requireAuth`, so `req.userId` is set;
 * falls back to IP (via the IPv6-safe helper) for the (unauthenticated)
 * preflight/edge cases.
 */
export const aiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as AuthenticatedRequest).userId ?? ipKeyGenerator(req.ip ?? "unknown"),
  message: { success: false, message: "Too many AI requests — please wait a minute and try again." }
});
