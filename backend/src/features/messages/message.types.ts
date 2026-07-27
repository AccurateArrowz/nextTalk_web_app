import type { Document, Types } from "mongoose";

export type MessageReadReceipt = {
  userId: string;
  readAt: string;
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

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  type: "text" | "image" | "video" | "audio" | "file";
  content?: string;
  media?: MediaMetadata;
  readBy: MessageReadReceipt[];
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

export interface IMessage {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: "text" | "image" | "video" | "audio" | "file";
  content?: string;
  media?: IMediaMetadata;
  readBy: IReadBy[];
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageDocument extends IMessage, Document {}
