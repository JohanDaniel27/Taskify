import invitations from "./routes/invitations";
import notifications from "./routes/notifications";
import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import { config } from "./config";
import { errorHandler } from "./middleware/error";
import authRoutes from "./routes/auth";
import memberRoutes from "./routes/members";
import taskRoutes from "./routes/tasks";
import projectRoutes from "./routes/project";
import workspaceRoutes from "./routes/workspace";

const app = express();

app.use(cors({
  origin: config.origins,
  credentials: true,
}));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});

app.use("/api/auth", authRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/workspaces", workspaceRoutes);

app.use("/api/invitations", invitations);
app.use("/api/notifications", notifications);
app.use(errorHandler);

export default app;
