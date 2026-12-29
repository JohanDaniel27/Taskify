import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { config } from "./config";
import app from "./app";
import { connectDB } from "./config/database";
import { setupSockets } from "./sockets/index";

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: { origin: config.origins, methods: ["GET", "POST", "PUT", "DELETE"] }
});

setupSockets(io);
app.set("io", io);

async function start() {
  await connectDB();
  const host = config.nodeEnv === "production" ? "0.0.0.0" : "127.0.0.1";
  server.listen(config.port, host, () => {
    console.log(`Server listening on port ${config.port} (${config.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error("Failed to start server", config.nodeEnv === "production" ? "" : err);
  process.exit(1);
});
