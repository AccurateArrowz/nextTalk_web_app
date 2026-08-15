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

    // Per-user "delete for me" records. Kept internal; never exposed to clients.
    deletedForMe: {
      type: [
        {
          _id: false,
          userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
          deletedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },

    deletedAt: { type: Date, default: null },

    reactions: {
      type: [
        {
          _id: false,
          userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
          emoji: { type: String, required: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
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

messageSchema.plugin(normalizeIdPlugin);

// Keep `deletedForMe` internal — it should never leak to other participants
messageSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    delete ret._id;
    delete ret.__v;
    delete ret.deletedForMe;
  },
});

messageSchema.set("toObject", {
  virtuals: true,
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    delete ret._id;
    delete ret.__v;
    delete ret.deletedForMe;
  },
});

// Paginating a conversation's message history in reverse-chronological order
messageSchema.index({ conversationId: 1, createdAt: -1 });

// Support soft-delete visibility filters
messageSchema.index({ deletedAt: 1 });
messageSchema.index({ "deletedForMe.userId": 1 });

export const MessageModel = model<any>("Message", messageSchema);
