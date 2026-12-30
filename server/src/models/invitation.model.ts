import { model, Schema } from "mongoose";

const schema = new Schema({
  digest: { type: String, unique: true, required:true, select:false },
  projectId: { type:String, required:true },
  issuer: { type:String, required:true },
  email: { type:String, required:true },
  role: { type:String, enum:["admin","member"] as const, required:true },
  expiresAt: { type:Date, expires:0, required:true },
}, { timestamps:true });
schema.index({projectId:1,email:1},{unique:true});
export const Invite = model("Invitation",schema);
