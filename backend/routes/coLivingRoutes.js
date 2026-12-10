import { Router } from "express";
import {
  createCoLivingListing,
  createRoommateRequest,
  listCoLivingListings,
  listMyCoLivingListings,
  listMyRoommateRequests,
  updateCoLivingListing,
  updateRoommateRequest,
} from "../controllers/coLivingController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.get("/", listCoLivingListings);
router.get("/mine", requireAuth, listMyCoLivingListings);
router.get("/requests/mine", requireAuth, listMyRoommateRequests);
router.post("/", requireAuth, requireRole("customer", "agent"), createCoLivingListing);
router.post("/:id/requests", requireAuth, requireRole("customer", "agent"), createRoommateRequest);
router.patch("/requests/:requestId", requireAuth, updateRoommateRequest);
router.patch("/:id", requireAuth, requireRole("customer", "agent", "admin"), updateCoLivingListing);

export default router;
