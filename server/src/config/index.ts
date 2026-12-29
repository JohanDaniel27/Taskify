import dotenv from "dotenv";

dotenv.config();

const jwtSecret = process.env.JWT_SECRET;
const mongodbUri = process.env.DATABASE_URL;
if (!jwtSecret || jwtSecret.length < 32) throw new Error("Set JWT_SECRET to at least 32 random characters");
if (!mongodbUri) throw new Error("Set DATABASE_URL");
if (process.env.NODE_ENV === "production" && !process.env.CLIENT_ORIGINS) throw new Error("Set CLIENT_ORIGINS");

const origins = (process.env.CLIENT_ORIGINS || "http://localhost:5173").split(",").map(value => {
  const url = new URL(value.trim());
  if (!["https:", "http:"].includes(url.protocol) || url.pathname !== "/" ||
      url.username || url.password || url.search || url.hash ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")) {
    throw new Error("CLIENT_ORIGINS requires exact web origins (HTTPS in production)");
  }
  return url.origin;
});

export const config = {
  port: Number(process.env.PORT || 5000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
  mongodbUri,
  origins,
  nodeEnv: process.env.NODE_ENV || "development",
};
