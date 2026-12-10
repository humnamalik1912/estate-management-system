import { Router } from "express";
import {
  createProperty,
  assignTenant,
  deleteProperty,
  listMyProperties,
  listProperties,
  updateProperty,
} from "../controllers/propertyController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.get("/mine", requireAuth, requireRole("agent", "admin"), listMyProperties);
router.route("/").get(listProperties).post(requireAuth, requireRole("agent", "admin"), createProperty);
router.patch("/:id", requireAuth, requireRole("agent", "admin"), updateProperty);
router.delete("/:id", requireAuth, requireRole("agent", "admin"), deleteProperty);
router.put("/:id/tenants", requireAuth, requireRole("admin"), assignTenant);

export default router;
