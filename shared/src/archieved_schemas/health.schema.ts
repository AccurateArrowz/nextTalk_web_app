import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("success"),
  service: z.string(),
  timestamp: z.string()
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
