const fs = require("node:fs");
const path = require("node:path");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const dbPath = path.join(__dirname, ".local-db");
fs.mkdirSync(dbPath, { recursive: true });
MongoMemoryServer.create({
  instance: { ip: "127.0.0.1", port: 27027, dbPath, storageEngine: "wiredTiger" },
  portGeneration: false,
}).then(db => {
  console.log("Local Taskify database ready");
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => db.stop({ doCleanup: false }));
  }
}).catch(() => { process.exitCode = 1; });
