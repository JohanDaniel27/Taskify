import mongoose from "mongoose";
import { config } from "./index";

// True when the connection string names a database, e.g. ".../taskify?retryWrites=true"
function uriHasDbName(uri: string): boolean {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/);
  return !!match && match[1].length > 0;
}

export async function connectDB() {
  try {
    const conn = await mongoose.connect(config.mongodbUri, {
      // Without this, a URI with no database name silently writes to "test"
      ...(uriHasDbName(config.mongodbUri) ? {} : { dbName: process.env.DATABASE_NAME || "taskify" }),
      serverSelectionTimeoutMS: 15000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error(
      "MongoDB connection failed. Check DATABASE_URL and that your Atlas " +
        "Network Access list allows this server's IP (0.0.0.0/0 for Render)."
    );
    throw err;
  }
}
