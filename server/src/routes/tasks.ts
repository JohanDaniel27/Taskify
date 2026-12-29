import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import * as taskController from "../controllers/task.controller";

const router = Router();
router.use(requireAuth);

router.get("/", taskController.listTasks);
router.use("/:id", taskController.checkTaskAccess);
router.route("/:id/activity").get(taskController.activity).post(taskController.activity);
router.get("/:id", (_req, res) => res.json(res.locals.task));
router.post("/", taskController.createTask);
router.put("/:id", taskController.updateTask);
router.delete("/:id", taskController.deleteTask);

export default router;
