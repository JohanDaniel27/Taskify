const fs = require("node:fs");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const template = fs.readFileSync(path.join(__dirname, ".env.example"), "utf8");
fs.writeFileSync(path.join(__dirname, ".env"),
  template.replace("JWT_SECRET=", "JWT_SECRET=" + randomBytes(48).toString("hex")),
  { flag: "wx", mode: 0o600 });
