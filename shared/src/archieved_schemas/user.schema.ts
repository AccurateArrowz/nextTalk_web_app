import { z } from "zod";

export const adminCreateUserSchema = z.object({
  username: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["user", "platformAdmin"]).optional(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  status: z.object({
    state: z.enum(["online", "offline", "away"]),
    lastSeenAt: z.coerce.date()
  }).optional()
});

export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
