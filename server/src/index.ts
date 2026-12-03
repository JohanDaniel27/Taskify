import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { config } from "./config";
import app from "./app";
import { connectDB } from "./config/database";
import { setupSockets } from "./sockets/index";

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: config.clientOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

setupSockets(io);
app.set("io", io);

async function start() {
  await connectDB();

  // Ensure a default workspace always exists
  const { WorkspaceModel } = await import("./models/workspace.model");
  const existing = await WorkspaceModel.findOne();
  if (!existing) {
    await WorkspaceModel.create({ name: "My Workspace", imageUrl: "" });
    console.log("Default workspace created");
  }

  server.listen(config.port, "0.0.0.0", () => {
    console.log(`Server listening on port ${config.port} (${config.nodeEnv})`);
    console.log(`Allowed origins: ${config.clientOrigins.join(", ")}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
