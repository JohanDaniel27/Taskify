import dotenv from "dotenv";

dotenv.config();

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

function required(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return devFallback;
}

const defaultOrigins = ["http://localhost:5173", "http://localhost:3000"];

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  isProduction,
  jwtSecret: required("JWT_SECRET", "dev-only-insecure-secret"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  mongodbUri: required("DATABASE_URL", "mongodb://localhost:27017/taskify"),
  // Comma-separated list of allowed frontend origins, e.g.
  // CLIENT_ORIGINS=https://taskify-djmp.vercel.app,http://localhost:5173
  clientOrigins: process.env.CLIENT_ORIGINS
    ? process.env.CLIENT_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
    : defaultOrigins,
};
