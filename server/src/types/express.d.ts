import "express";
import type { Session } from "../auth/session";

declare global {
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}
