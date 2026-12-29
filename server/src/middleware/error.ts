import { Request, Response, NextFunction } from "express";
import { config } from "../config";

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (config.nodeEnv !== "production") console.error(err);
  const status = err.status || 500;
  const message = status >= 500 ? "Internal Server Error" : err.message;
  res.status(status).json({ message, ...(config.nodeEnv === "development" && { stack: err.stack }) });
}