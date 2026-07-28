import type { NextFunction, Response } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { userService } from "@features/users/user.service.js";
import { sendSuccess } from "@utils/response.js";

const uploadsDir = path.resolve(process.cwd(), "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadsDir);
  },
  filename: (_req, file, callback) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `profile-${uniqueSuffix}${extension}`);
  }
});

export const profileImageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      callback(new Error("Only image uploads are allowed"));
      return;
    }

    callback(null, true);
  }
}).single("profileImage");

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await userService.getMe(req.userId as string);
    sendSuccess(res, { user: result });
  } catch (error) {
    next(error);
  }
}

export async function patchMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const file = req.file as Express.Multer.File | undefined;
    const avatarUrl = file ? `/uploads/${file.filename}` : undefined;
    const input = { ...req.body, ...(avatarUrl ? { avatarUrl } : {}) };

    const toNullable = (value: unknown) =>
      typeof value === "string" && value.trim() === "" ? null : value;
    if ("firstName" in input) input.firstName = toNullable(input.firstName);
    if ("lastName" in input) input.lastName = toNullable(input.lastName);

    const toBoolean = (value: unknown) =>
      value === "true" || value === true || value === "on";
    if ("focusMode" in input) input.focusMode = toBoolean(input.focusMode);
    if ("allowMessageFromNonFriends" in input)
      input.allowMessageFromNonFriends = toBoolean(input.allowMessageFromNonFriends);

    const result = await userService.updateMe(req.userId as string, input);

    sendSuccess(res, { user: result }, "Profile updated successfully");
  } catch (error) {
    next(error);
  }
}

export async function updatePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = req.body;
    await userService.updatePassword(req.userId as string, input);
    sendSuccess(res, null, "Password updated successfully");
  } catch (error) {
    next(error);
  }
}

export async function searchUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const q = (req.query.q as string | undefined) ?? "";
    const results = await userService.searchByUsername(q, req.userId as string);
    sendSuccess(res, { users: results });
  } catch (error) {
    next(error);
  }
}

export async function updateFocusMode(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const enabled = Boolean(req.body.enabled);
    const user = await userService.setFocusMode(req.userId as string, enabled);
    sendSuccess(res, { user }, `Focus mode ${enabled ? "enabled" : "disabled"}`);
  } catch (error) {
    next(error);
  }
}
