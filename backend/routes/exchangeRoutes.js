import { Router } from "express";
import {
  createExchangeListing,
  createExchangeProposal,
  listExchangeListings,
  listListingProposals,
  listMyExchangeListings,
  listMyExchangeProposals,
  updateExchangeListing,
  updateExchangeProposal,
} from "../controllers/exchangeController.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";

const router = Router();

router.get("/", listExchangeListings);
router.get("/mine", requireAuth, requireRole("agent", "admin"), listMyExchangeListings);
router.get("/proposals/mine", requireAuth, listMyExchangeProposals);
router.post("/", requireAuth, requireRole("agent", "admin"), createExchangeListing);
router.get("/:id/proposals", requireAuth, requireRole("agent", "admin"), listListingProposals);
router.post("/:id/proposals", requireAuth, requireRole("customer", "agent"), createExchangeProposal);
router.patch("/proposals/:proposalId", requireAuth, updateExchangeProposal);
router.patch("/:id", requireAuth, requireRole("agent", "admin"), updateExchangeListing);

export default router;
