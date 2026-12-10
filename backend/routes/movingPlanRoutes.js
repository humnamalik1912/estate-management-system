import { Router } from "express";
import {
  createMovingPlan,
  deleteMovingPlan,
  listMovingPlans,
  updateMovingPlan,
} from "../controllers/movingPlanController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.use(requireAuth, requireRole("customer", "agent", "admin"));
router.get("/", listMovingPlans);
router.post("/", createMovingPlan);
router.patch("/:id", updateMovingPlan);
router.delete("/:id", deleteMovingPlan);

export default router;
