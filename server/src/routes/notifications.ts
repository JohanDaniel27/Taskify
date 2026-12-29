import { Router } from "express";
import { isObjectIdOrHexString } from "mongoose";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { Activity } from "../models/activity.model";
import { ProjectMemberModel } from "../models/project-member.model";

const router = Router();
router.use(requireAuth);

// A new membership after removal has a different id and cannot inherit old notifications.
async function filter(userId: string) {
  const ids = await ProjectMemberModel.distinct("_id", {userId});
  return { recipients: { $in: ids } };
}

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    const scope = await filter(userId);
    const { before } = req.query;
    if (before && !isObjectIdOrHexString(before)) return res.status(400).json({message:"Invalid cursor"});
    const [rows, unread] = await Promise.all([
      Activity.find({...scope, ...(req.query.unread === "true" ? {readBy:{$ne:userId}} : {}), ...(before ? {_id: {$lt: before}} : {})})
        .select("+readBy").sort({_id:-1}).limit(31).lean(),
      Activity.countDocuments({...scope, readBy: {$ne:userId}}),
    ]);
    const items = rows.slice(0,30).map(({recipients,readBy,...row}) => ({
      ...row, read: readBy?.some(id => String(id) === userId) ?? false,
    }));
    res.json({items, unread, more: rows.length > 30});
  } catch (err) { next(err); }
});

router.put("/read", async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    const id = req.body?.id;
    if (id !== undefined && !isObjectIdOrHexString(id)) return res.status(400).json({message:"Invalid id"});
    if (!id && req.body?.all !== true) return res.status(400).json({message:"Select notifications"});
    await Activity.updateMany({...await filter(userId), ...(id ? {_id:id} : {})}, {$addToSet:{readBy:userId}});
    res.status(204).end();
  } catch (err) { next(err); }
});

export default router;
