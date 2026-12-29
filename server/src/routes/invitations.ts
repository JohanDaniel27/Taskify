import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import { isObjectIdOrHexString, model, Schema } from "mongoose";
import { config } from "../config";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { UserModel } from "../models/user.model";
import { getProjectById, isProjectAdmin, isProjectMember, addProjectMember } from "../services/project.service";

const schema = new Schema({
  digest: { type: String, unique: true, required:true, select:false },
  projectId: { type:String, required:true },
  issuer: { type:String, required:true },
  email: { type:String, required:true },
  role: { type:String, enum:["admin","member"] as const, required:true },
  expiresAt: { type:Date, expires:0, required:true },
}, { timestamps:true });
schema.index({projectId:1,email:1},{unique:true});
const Invite = model("Invitation",schema);
const hash = (value:string) => createHash("sha256").update(value).digest("hex");
const router = Router();
router.use(requireAuth);

router.post("/accept", async (req:AuthRequest,res,next) => {
  try {
    const token = req.body?.token;
    if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) {
      return res.status(400).json({message:"Invalid invitation link."});
    }
    const userId = req.user!.userId;
    const user = await UserModel.findById(userId).select("email");
    const invite = await Invite.findOne({digest:hash(token),expiresAt:{$gt:new Date()}});
    if (!invite || !await isProjectAdmin(invite.projectId,invite.issuer) || !await getProjectById(invite.projectId)) {
      return res.status(410).json({message:"Invitation expired, revoked or already used."});
    }
    if (user?.email !== invite.email) return res.status(403).json({message:"Sign in with the invited email address."});
    const claimed = await Invite.findOneAndDelete({_id:invite._id,digest:hash(token),expiresAt:{$gt:new Date()}});
    if (!claimed) return res.status(410).json({message:"Invitation no longer available."});
    await addProjectMember(claimed.projectId,userId,claimed.role);
    res.json({projectId:claimed.projectId});
  } catch(err) {next(err)}
});

router.use("/:projectId", async (req:AuthRequest,res,next) => {
  try {
    if (!isObjectIdOrHexString(req.params.projectId) ||
        !await isProjectAdmin(req.params.projectId,req.user!.userId)) {
      return res.status(403).json({message:"Project admin access required."});
    }
    next();
  } catch(err) {next(err)}
});

router.get("/:projectId",async (req,res,next)=>{
  try {
    res.json(await Invite.find({projectId:req.params.projectId,expiresAt:{$gt:new Date()}})
      .select("email role expiresAt").sort({createdAt:-1}).lean());
  } catch(err) {next(err)}
});

router.delete("/:projectId/:id",async (req,res,next)=>{
  try {
    if (!isObjectIdOrHexString(req.params.id)) return res.sendStatus(400);
    await Invite.deleteOne({_id:req.params.id,projectId:req.params.projectId});
    res.sendStatus(204);
  } catch(err) {next(err)}
});

router.post("/:projectId",async (req:AuthRequest,res,next)=>{
  try {
    const {projectId} = req.params;
    const issuer = req.user!.userId;
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const role = req.body?.role ?? "member";
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length>254 || !["admin","member"].includes(role)) {
      return res.status(400).json({message:"Enter a valid email and role."});
    }
    const project = await getProjectById(projectId);
    if (!project) return res.status(404).json({message:"Project not found."});
    const user = await UserModel.findOne({email});
    if (user && await isProjectMember(projectId,user.id)) return res.status(409).json({message:"Already a project member."});
    const recent = await Invite.countDocuments({issuer,updatedAt:{$gt:new Date(Date.now()-3600000)}});
    if (recent >= 30 || await Invite.exists({projectId,email,updatedAt:{$gt:new Date(Date.now()-60000)}})) {
      return res.status(429).json({message:"Please wait before sending another invitation."});
    }
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now()+7*86400000);
    await Invite.findOneAndUpdate({projectId,email},{issuer,role,expiresAt,digest:hash(token)},{upsert:true});
    const link = new URL("/invite#"+token,config.origins[0]).href;
    let delivery = "manual";
    if (process.env.RESEND_API_KEY && process.env.INVITE_FROM) {
      try {
        const result = await fetch("https://api.resend.com/emails",{
          method:"POST",signal:AbortSignal.timeout(10000),
          headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.RESEND_API_KEY},
          body:JSON.stringify({from:process.env.INVITE_FROM,to:[email],subject:"Taskify project invitation",
            text:"You have been invited to "+project.name+" as "+role+". Open the link and sign in with this email within seven days.\n\n"+link}),
        });
        delivery = result.ok ? "queued" : "failed";
      } catch {delivery = "failed"}
    }
    res.set("Cache-Control","no-store").status(201).json({delivery,link,expiresAt});
  } catch(err) {next(err)}
});

export default router;
