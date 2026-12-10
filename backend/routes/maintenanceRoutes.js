import { Router } from "express";
import {
  createMaintenanceRequest,
  downloadMaintenanceImage,
  listMaintenanceRequests,
  maintenanceSummary,
  updateMaintenanceRequest,
} from "../controllers/maintenanceController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { complaintUpload } from "../middleware/uploads.js";

const router = Router();

router.use(requireAuth);
router.post("/", requireRole("customer", "agent", "admin"), complaintUpload.array("images", 5), createMaintenanceRequest);
router.get("/summary", requireRole("admin", "maintenance"), maintenanceSummary);
router.get("/", listMaintenanceRequests);
router.patch("/:id", requireRole("admin", "maintenance"), updateMaintenanceRequest);
router.get("/:id/images/:imageId", downloadMaintenanceImage);

export default router;
