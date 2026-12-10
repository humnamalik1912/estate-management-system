import { Router } from "express";
import { currentUser, listAccounts, login, logout, register, updateCurrentUser } from "../controllers/authController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/users", requireAuth, requireRole("admin"), listAccounts);
router.get("/me", requireAuth, currentUser);
router.patch("/me", requireAuth, updateCurrentUser);

export default router;
