import { Schema } from "mongoose";

/**
 * Mongoose plugin to automatically include virtual `id` field
 * and delete `_id` and `__v` when serializing to JSON or JS objects.
 */
export function normalizeIdPlugin(schema: Schema) {
  const transform = (_doc: any, ret: any) => {
    delete ret._id;
    delete ret.__v;
  };

  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform,
  });

  schema.set("toObject", {
    virtuals: true,
    versionKey: false,
    transform,
  });
}
