import { z } from "zod";

export const adminCreateUserSchema = z.object({
  username: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["user", "platformAdmin"]).optional(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
});

export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
