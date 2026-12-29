import { AuthRequest as Request } from "../middleware/auth";
import { Response, NextFunction } from "express";
import * as userService from "../services/user.service";

export async function listMembers(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await userService.getVisibleUsers(req.user!.userId));
  } catch (error) { next(error); }
}

export async function getMember(req: Request, res: Response, next: NextFunction) {
  try {
    const member = (await userService.getVisibleUsers(req.user!.userId)).find(m => m.id === req.params.id);
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json(member);
  } catch (error) { next(error); }
}

export async function updateMember(req: Request, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId !== req.params.id) return res.sendStatus(403);
    const member = await userService.updateUser(req.params.id, { name: req.body.name, avatarUrl: req.body.avatarUrl });
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json(member);
  } catch (error) { next(error); }
}

export async function deleteMember(req: Request, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId !== req.params.id) return res.sendStatus(403);
    const deleted = await userService.deleteUser(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Member not found" });
    res.status(204).end();
  } catch (error) { next(error); }
}
