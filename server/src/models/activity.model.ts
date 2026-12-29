import { Schema, model } from "mongoose";

const schema = new Schema({
  taskId: { type: Schema.Types.ObjectId, required: true },
  actorId: { type: Schema.Types.ObjectId, required: true },
  actor: { type: String, required: true },
  kind: { type: String, enum: ["comment", "change"], required: true },
  text: { type: String, required: true, maxlength: 2000 },
}, { timestamps: true });
schema.index({taskId: 1, _id: -1});

export const Activity = model("TaskActivity", schema);
