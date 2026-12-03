import { Router } from "express";
import { deletePost, getAdminPosts } from "../controllers/blogController";
import { limitAttempts } from "../middleware/limitAttempts";
import adminMiddleware from "../middleware/admin.middleware";
import {
  loginAdmin,
  logoutAdmin,
  verifyAdmin,
  getAdminMetrics,
  getAdminUsers,
  deleteAdminUser,
} from "../controllers/adminController";

const router = Router();

router.post("/login", limitAttempts(10, 15 * 60 * 1000), loginAdmin);
router.post("/logout", logoutAdmin);
router.use(adminMiddleware);
router.get("/verify", verifyAdmin);
router.get("/metrics", getAdminMetrics);
router.get("/users", getAdminUsers);
router.get("/posts", getAdminPosts);
router.delete("/posts/:id", deletePost);
router.delete("/users/:id", deleteAdminUser);

export default router;
