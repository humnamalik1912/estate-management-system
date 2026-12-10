import { Router } from "express";
import {
  cancelAuction,
  createAuction,
  getAuction,
  listAuctions,
  listMyAuctions,
  placeBid,
} from "../controllers/auctionController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.get("/", listAuctions);
router.get("/mine", requireAuth, listMyAuctions);
router.post("/", requireAuth, requireRole("agent", "admin"), createAuction);
router.get("/:id", getAuction);
router.post("/:id/bids", requireAuth, requireRole("customer", "agent"), placeBid);
router.patch("/:id", requireAuth, requireRole("agent", "admin"), cancelAuction);

export default router;
