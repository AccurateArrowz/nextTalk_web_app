import { Schema, model } from "mongoose";
import { normalizeIdPlugin } from "@utils/normalize-id.plugin.js";

const messageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["text", "image", "video", "audio", "file"], default: "text" },

    // Text body for "text" messages; optional caption for any media type.
    content: { type: String, maxlength: 5000, default: null },

    // Required for "image" | "video" | "audio" | "file"; absent for "text".
    media: {
      url: { type: String },
      mimeType: { type: String },
      sizeBytes: { type: Number },
      durationSeconds: { type: Number },  // audio/video only
      width: { type: Number },            // image/video only
      height: { type: Number },           // image/video only
      thumbnailUrl: { type: String },     // video only — poster frame
      altText: { type: String, default: null }, // image only — a11y, for screen readers
    },

    readBy: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        readAt: { type: Date, default: Date.now },
      },
    ],

    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.pre("validate", function (next) {
  if (this.type === "text" && !this.content) {
    return next(new Error("Text messages require content."));
  }
  if (this.type !== "text" && !this.media?.url) {
    return next(new Error(`"${this.type}" messages require media.url.`));
  }
  next();
});

messageSchema.index({ conversationId: 1, createdAt: -1 });

messageSchema.plugin(normalizeIdPlugin);

// Paginating a conversation's message history in reverse-chronological order
messageSchema.index({ conversationId: 1, createdAt: -1 });

export const MessageModel = model<any>("Message", messageSchema);
