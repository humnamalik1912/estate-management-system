import { Router } from "express";
import {
  cancelVisit,
  createVisit,
  getAvailability,
  listVisits,
  reviewVisit,
  setAvailability,
} from "../controllers/visitsController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.use(requireAuth);
router.get("/availability/:propertyId", getAvailability);
router.put("/availability", requireRole("agent", "admin"), setAvailability);
router.post("/", requireRole("customer", "agent"), createVisit);
router.get("/", listVisits);
router.patch("/:id", requireRole("agent", "admin"), reviewVisit);
router.delete("/:id", cancelVisit);

export default router;
