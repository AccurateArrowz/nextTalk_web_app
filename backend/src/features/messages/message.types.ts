import type { Document, Types } from "mongoose";

export type MessageReadReceipt = {
  userId: string;
  readAt: string;
};

export type MessageReaction = {
  userId: string;
  emoji: string;
  createdAt: string;
};

export type MessageDeleteRecord = {
  userId: string;
  deletedAt: string;
};

export type MediaMetadata = {
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number;  // audio/video only
  width?: number;            // image/video only
  height?: number;           // image/video only
  thumbnailUrl?: string;     // video only — poster frame
  altText?: string;          // image only — a11y, for screen readers
};

export type SendMessageInput = {
  conversationId: string;
  content?: string;  // required for "text", optional for media types
  type?: "text" | "image" | "video" | "audio" | "file";
  media?: MediaMetadata;  // required for non-text types
};

export type SoftDeleteScope = "me" | "everyone";

export type AddReactionInput = {
  emoji: string;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  type: "text" | "image" | "video" | "audio" | "file";
  content?: string;
  media?: MediaMetadata;
  readBy: MessageReadReceipt[];
  reactions: MessageReaction[];
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export interface IReadBy {
  userId: Types.ObjectId;
  readAt: Date;
}

export interface IMediaMetadata {
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number;
  width?: number;
  height?: number;
  thumbnailUrl?: string;
  altText?: string;
}

export interface IDeletedForMe {
  userId: Types.ObjectId;
  deletedAt: Date;
}

export interface IMessageReaction {
  userId: Types.ObjectId;
  emoji: string;
  createdAt: Date;
}

export interface IMessage {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: "text" | "image" | "video" | "audio" | "file";
  content?: string;
  media?: IMediaMetadata;
  readBy: IReadBy[];
  deletedForMe: IDeletedForMe[];
  deletedAt?: Date | null;
  reactions: IMessageReaction[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageDocument extends IMessage, Document {}
