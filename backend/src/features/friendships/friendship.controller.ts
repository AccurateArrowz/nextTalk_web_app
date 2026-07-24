import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { friendshipService } from "@features/friendships/friendship.service.js";
import { sendError, sendSuccess } from "@utils/response.js";

function getParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** POST /friends/request — { recipientId } */
export async function sendFriendRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { recipientId } = req.body as { recipientId?: string };
    if (!recipientId) {
      sendError(res, "recipientId is required", 400);
      return;
    }
    const friendship = await friendshipService.sendRequest(
      req.authUserId as string,
      recipientId
    );
    sendSuccess(res, { friendship }, "Friend request sent", 201);
  } catch (error) {
    next(error);
  }
}

/** PATCH /friends/request/:id — { action: "accept" | "decline" } */
export async function respondToFriendRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { action } = req.body as { action?: "accept" | "decline" };
    if (action !== "accept" && action !== "decline") {
      sendError(res, "action must be 'accept' or 'decline'", 400);
      return;
    }
    const friendship = await friendshipService.respondToRequest(
      req.authUserId as string,
      getParamValue(req.params.id) as string,
      action
    );
    sendSuccess(
      res,
      { friendship },
      action === "accept" ? "Friend request accepted" : "Friend request declined"
    );
  } catch (error) {
    next(error);
  }
}

/** GET /friends — accepted friends list */
export async function listFriends(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const friends = await friendshipService.listFriends(req.authUserId as string);
    sendSuccess(res, { friends });
  } catch (error) {
    next(error);
  }
}

/** GET /friends/requests/incoming — pending requests sent to me */
export async function listIncomingRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const requests = await friendshipService.listIncomingRequests(req.authUserId as string);
    sendSuccess(res, { requests });
  } catch (error) {
    next(error);
  }
}

/** GET /friends/requests/outgoing — pending requests I sent */
export async function listOutgoingRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const requests = await friendshipService.listOutgoingRequests(req.authUserId as string);
    sendSuccess(res, { requests });
  } catch (error) {
    next(error);
  }
}

/** DELETE /friends/:friendId — unfriend */
export async function removeFriend(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    await friendshipService.removeFriend(
      req.authUserId as string,
      getParamValue(req.params.friendId) as string
    );
    sendSuccess(res, null, "Friend removed");
  } catch (error) {
    next(error);
  }
}

/** POST /friends/block — { targetId } */
export async function blockUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { targetId } = req.body as { targetId?: string };
    if (!targetId) {
      sendError(res, "targetId is required", 400);
      return;
    }
    await friendshipService.blockUser(req.authUserId as string, targetId);
    sendSuccess(res, null, "User blocked");
  } catch (error) {
    next(error);
  }
}
