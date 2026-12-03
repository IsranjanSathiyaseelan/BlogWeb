import express from "express";
import {
  signupUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} from "../controllers/userController";
import { limitAttempts } from "../middleware/limitAttempts";
import authMiddleware from "../middleware/auth.middleware";

const router = express.Router();

router.post("/signup", limitAttempts(10, 60 * 60 * 1000), signupUser);
router.post("/login", limitAttempts(20, 15 * 60 * 1000), loginUser);
router.post("/logout", logoutUser);
router.get("/me", authMiddleware, getCurrentUser);

export default router;