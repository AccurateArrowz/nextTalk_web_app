import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { env } from "@config/env.js";
import { ConversationModel } from "@features/conversations/conversation.model.js";
import { verifyAccessToken } from "@features/auth/auth-token.helper.js";

type AuthedSocket = Socket & {
  data: Socket["data"] & {
    userId?: string;
    userRole?: "user" | "platformAdmin";
  };
};

let io: SocketIOServer | null = null;

function extractToken(socket: Socket) {
  const authToken = socket.handshake.auth?.token;

  if (typeof authToken === "string" && authToken.trim()) {
    return authToken;
  }

  return undefined;
}

async function authenticateSocket(socket: Socket) {
  const token = extractToken(socket);

  if (!token) {
    throw new Error("Authentication required");
  }

  const authedUser = await verifyAccessToken(token);

  const authedSocket = socket as AuthedSocket;
  authedSocket.data.userId = authedUser.userId;
  authedSocket.data.userRole = authedUser.userRole;
}

export function initSocketServer(httpServer: HttpServer) {
  if (io) {
    return io;
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      await authenticateSocket(socket);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    console.log("socket connected");
    console.log("socket connected");


    socket.on("conversation:join", async (conversationId: string, ack?: (response: unknown) => void) => {
      try {
        const userId = (socket as AuthedSocket).data.userId;
        console.log("socket connected; userId:", userId);

        if (!userId) {
          throw new Error("Unauthorized");
        }
        const conversation = await ConversationModel.exists({
          _id: conversationId,
          "participants.userId": userId
        });

        if (!conversation) {
          throw new Error("Conversation not found");
        }

        await socket.join(`conversation:${conversationId}`);
        ack?.({ success: true, conversationId });
      } catch (error) {
        ack?.({
          success: false,
          message: error instanceof Error ? error.message : "Unable to join conversation"
        });
      }
    });

    socket.on("typing:start", (payload: { conversationId?: string }, ack?: (response: unknown) => void) => {
      const userId = (socket as AuthedSocket).data.userId;
      const conversationId = payload?.conversationId;

      if (!userId || !conversationId) {
        ack?.({ success: false, message: "conversationId is required" });
        return;
      }

      socket.to(`conversation:${conversationId}`).emit("typing:start", {
        conversationId,
        userId
      });

      ack?.({ success: true });
    });

    socket.on("typing:stop", (payload: { conversationId?: string }, ack?: (response: unknown) => void) => {
      const userId = (socket as AuthedSocket).data.userId;
      const conversationId = payload?.conversationId;

      if (!userId || !conversationId) {
        ack?.({ success: false, message: "conversationId is required" });
        return;
      }

      socket.to(`conversation:${conversationId}`).emit("typing:stop", {
        conversationId,
        userId
      });

      ack?.({ success: true });
    });
  });

  return io;
}

export function getSocketServer() {
  if (!io) {
    throw new Error("Socket server has not been initialised");
  }

  return io;
}
