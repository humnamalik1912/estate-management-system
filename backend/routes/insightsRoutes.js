import { Router } from "express";
import { dashboardAnalytics, listAuditLogs, locationInsights } from "../controllers/insightsController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.get("/locations", requireAuth, locationInsights);
router.get("/dashboard", requireAuth, requireRole("admin"), dashboardAnalytics);
router.get("/audit", requireAuth, requireRole("admin"), listAuditLogs);

export default router;
