import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JwtPayload } from "../types";

import { config } from "../config";
const secret = config.jwtSecret;

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ message: "Missing token" });

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.role || req.user.role.toLowerCase() !== "admin") {
    return res.status(403).json({ message: "Admin role required" });
  }
  next();
}
