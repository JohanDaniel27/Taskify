import { AuthRequest } from "../middleware/auth";
import { getAllWorkspaces } from "../services/workspace.service";
import { UserModel } from "../models/user.model";
import { ProjectModel } from "../models/project.model";
import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import * as workspaceController from "../controllers/workspace.controller";

const router = Router();
router.use(requireAuth);

router.use("/:id", async (req: AuthRequest, res, next) => {
  try {
    const id = req.params.id;
    const owned = await getAllWorkspaces(req.user!.userId);
    if (!owned.some(w => w.id === id)) return res.sendStatus(404);
    if (req.method === "DELETE") {
      const personal = await UserModel.exists({ _id: req.user!.userId, workspaceId: id });
      if (personal || await ProjectModel.exists({ workspaceId: id })) {
        return res.status(409).json({ message: "Cannot remove personal or non-empty workspace" });
      }
    }
    next();
  } catch (error) { next(error); }
});

router.get("/", workspaceController.listWorkspaces);
router.get("/:id", workspaceController.getWorkspace);
router.post("/", requireAdmin, workspaceController.createWorkspace);
router.put("/:id", requireAdmin, workspaceController.updateWorkspace);
router.delete("/:id", requireAdmin, workspaceController.deleteWorkspace);

export default router;
