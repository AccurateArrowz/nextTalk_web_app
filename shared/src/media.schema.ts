import { z } from "zod";

export const createUploadUrlSchema = z.object({
  category: z.enum(["avatar", "chat-attachment"]),
  contentType: z.string().min(1),
  fileName: z.string().min(1).optional(),
  fileSize: z.number().int().positive().optional()
});

export type CreateUploadUrlBody = z.infer<typeof createUploadUrlSchema>;
