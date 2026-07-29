import { Router } from "express";
import { broadcastMessage } from "@features/admin/broadcast.controller.js";
import { requireAdmin, requireAuth } from "@middleware/require-auth.js";

export const adminBroadcastRouter = Router();

adminBroadcastRouter.use(requireAuth, requireAdmin);
adminBroadcastRouter.post("/", broadcastMessage);
