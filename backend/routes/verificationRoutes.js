import { Router } from "express";
import {
  downloadVerificationDocument,
  listAllVerifications,
  listMyVerifications,
  reviewVerification,
  submitVerification,
  verificationSummary,
} from "../controllers/verificationController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { verificationUpload } from "../middleware/uploads.js";

const router = Router();

router.use(requireAuth);
router.post("/", requireRole("agent", "admin"), verificationUpload.single("document"), submitVerification);
router.get("/mine", requireRole("agent", "admin"), listMyVerifications);
router.get("/summary", requireRole("admin"), verificationSummary);
router.get("/", requireRole("admin"), listAllVerifications);
router.get("/:id/document", downloadVerificationDocument);
router.patch("/:id", requireRole("admin"), reviewVerification);

export default router;
