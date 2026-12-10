import mongoose from "mongoose";
import { CoLivingListing, RoommateRequest } from "../models/CoLiving.js";
import { scoreLifestyleCompatibility } from "../services/lifestyleCompatibility.js";
import { recordAudit } from "../services/audit.js";

const TYPES = ["Private room", "Shared room", "Studio", "Shared apartment"];
const STATUS_UPDATES = ["open", "paused", "withdrawn"];
const PREFERENCES = {
  smoking: ["any", "no", "sometimes", "yes"],
  pets: ["any", "no", "yes"],
  routine: ["any", "early", "flexible", "late"],
  cleanliness: ["any", "relaxed", "balanced", "tidy"],
  social: ["any", "quiet", "balanced", "social"],
};

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normalizePreferences(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = {};
  for (const [key, choices] of Object.entries(PREFERENCES)) {
    const choice = value[key] ?? "any";
    if (!choices.includes(choice)) return null;
    result[key] = choice;
  }
  return result;
}

function normalizeAmenities(value) {
  if (value === undefined) return [];
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : null;
  if (!items || items.length > 12 || items.some((item) => typeof item !== "string")) return null;
  const cleaned = [...new Set(items.map((item) => item.trim()).filter(Boolean))];
  if (cleaned.some((item) => item.length > 50)) return null;
  return cleaned;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function populateRequest(request) {
  await request.populate([
    { path: "listingId", select: "title location monthlyRent accommodationType status" },
    { path: "hostId", select: "name" },
    { path: "requesterId", select: "name" },
  ]);
  return request;
}

export async function listCoLivingListings(req, res, next) {
  try {
    const query = { status: "open" };
    const location = cleanText(req.query.location, 120);
    if (location) query.location = { $regex: escapeRegex(location), $options: "i" };
    if (req.query.accommodationType) {
      if (!TYPES.includes(req.query.accommodationType)) return res.status(400).json({ error: "Choose a valid accommodation type" });
      query.accommodationType = req.query.accommodationType;
    }
    if (req.query.maxBudget !== undefined && req.query.maxBudget !== "") {
      const maxBudget = Number(req.query.maxBudget);
      if (!Number.isFinite(maxBudget) || maxBudget < 0 || maxBudget > 2000000000) {
        return res.status(400).json({ error: "Enter a valid maximum monthly budget" });
      }
      query.monthlyRent = { $lte: maxBudget };
    }
    const listings = await CoLivingListing.find(query)
      .populate("hostId", "name")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json(listings);
  } catch (error) {
    return next(error);
  }
}

export async function listMyCoLivingListings(req, res, next) {
  try {
    const query = req.user.role === "admin" ? {} : { hostId: req.user.id };
    const listings = await CoLivingListing.find(query).sort({ createdAt: -1 }).limit(200);
    return res.json(listings);
  } catch (error) {
    return next(error);
  }
}

export async function createCoLivingListing(req, res, next) {
  try {
    const body = req.body || {};
    const title = cleanText(body.title, 120);
    const description = cleanText(body.description, 1000);
    const location = cleanText(body.location, 240);
    const monthlyRent = Number(body.monthlyRent);
    const accommodationType = body.accommodationType;
    const preferences = normalizePreferences(body.preferences || {});
    const amenities = normalizeAmenities(body.amenities);
    const dateOnly = typeof body.availableFrom === "string" ? body.availableFrom : "";
    const availableFrom = dateOnly ? new Date(`${dateOnly}T00:00:00.000Z`) : undefined;
    const today = new Date().toISOString().slice(0, 10);
    if (title.length < 4 || description.length < 10 || location.length < 3
      || !Number.isFinite(monthlyRent) || monthlyRent < 0 || monthlyRent > 2000000000
      || !TYPES.includes(accommodationType) || !preferences || !amenities
      || (dateOnly && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)
        || Number.isNaN(availableFrom.getTime()) || availableFrom.toISOString().slice(0, 10) !== dateOnly
        || dateOnly < today))) {
      return res.status(400).json({ error: "Enter valid room details, rent, availability, and lifestyle preferences" });
    }
    const listing = await CoLivingListing.create({
      hostId: req.user.id,
      title,
      description,
      location,
      monthlyRent,
      accommodationType,
      availableFrom,
      amenities,
      preferences,
    });
    await recordAudit(req.user.id, "coliving.listing.created", "coliving-listing", listing._id);
    await listing.populate("hostId", "name");
    return res.status(201).json({ listing });
  } catch (error) {
    return next(error);
  }
}

export async function updateCoLivingListing(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Co-living listing not found" });
    const status = req.body?.status;
    if (!STATUS_UPDATES.includes(status)) return res.status(400).json({ error: "Choose open, paused, or withdrawn" });
    const listing = await CoLivingListing.findById(req.params.id);
    if (!listing || (req.user.role !== "admin" && String(listing.hostId) !== req.user.id)) {
      return res.status(404).json({ error: "Co-living listing not found" });
    }
    if (listing.status === "filled") return res.status(409).json({ error: "This room has already been filled" });
    if (status === "open" && !["paused", "withdrawn"].includes(listing.status)) {
      return res.status(409).json({ error: "Only paused or withdrawn listings can be reopened" });
    }
    const updated = await CoLivingListing.findOneAndUpdate(
      { _id: listing._id, status: listing.status },
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(409).json({ error: "This listing changed; refresh and try again" });
    await recordAudit(req.user.id, `coliving.listing.${status}`, "coliving-listing", updated._id);
    return res.json({ listing: updated });
  } catch (error) {
    return next(error);
  }
}

export async function createRoommateRequest(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Co-living listing not found" });
    const listing = await CoLivingListing.findOne({ _id: req.params.id, status: "open" });
    if (!listing) return res.status(404).json({ error: "This room is no longer available" });
    if (String(listing.hostId) === req.user.id) return res.status(400).json({ error: "You cannot request to join your own listing" });
    const message = cleanText(req.body?.message, 800);
    const lifestyle = normalizePreferences(req.body?.lifestyle);
    if (message.length < 10 || !lifestyle) return res.status(400).json({ error: "Write a short introduction and complete your lifestyle preferences" });

    const compatibilityScore = scoreLifestyleCompatibility(listing.preferences, lifestyle);
    const request = await RoommateRequest.create({
      listingId: listing._id,
      hostId: listing.hostId,
      requesterId: req.user.id,
      message,
      lifestyle,
      compatibilityScore,
      activeKey: `${listing._id}:${req.user.id}`,
      history: [{ status: "pending", actorId: req.user.id, message, compatibilityScore }],
    });
    await recordAudit(req.user.id, "coliving.request.created", "roommate-request", request._id);
    await populateRequest(request);
    return res.status(201).json({ request });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "You already have an active request for this room" });
    return next(error);
  }
}

export async function listMyRoommateRequests(req, res, next) {
  try {
    const query = req.user.role === "admin"
      ? {}
      : { $or: [{ requesterId: req.user.id }, { hostId: req.user.id }] };
    const requests = await RoommateRequest.find(query).sort({ updatedAt: -1 }).limit(200);
    await Promise.all(requests.map(populateRequest));
    return res.json(requests);
  } catch (error) {
    return next(error);
  }
}

export async function updateRoommateRequest(req, res, next) {
  let acceptedListingId = null;
  try {
    if (!mongoose.isValidObjectId(req.params.requestId)) return res.status(404).json({ error: "Roommate request not found" });
    const request = await RoommateRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ error: "Roommate request not found" });
    const action = req.body?.status;
    const isHost = req.user.role === "admin" || String(request.hostId) === req.user.id;
    const isRequester = String(request.requesterId) === req.user.id;
    if (!isHost && !isRequester) return res.status(404).json({ error: "Roommate request not found" });
    if (!["accepted", "declined", "withdrawn"].includes(action)) return res.status(400).json({ error: "Choose a valid request action" });
    if (request.status !== "pending") return res.status(409).json({ error: "This roommate request is no longer active" });
    if (action === "withdrawn" && !isRequester) return res.status(403).json({ error: "Only the requester can withdraw this request" });
    if (["accepted", "declined"].includes(action) && !isHost) return res.status(403).json({ error: "Only the host can review this request" });

    if (action === "accepted") {
      const listing = await CoLivingListing.findOneAndUpdate(
        { _id: request.listingId, status: "open" },
        { $set: { status: "filled" } },
        { new: true },
      );
      if (!listing) return res.status(409).json({ error: "This room has already been filled or paused" });
      acceptedListingId = listing._id;
    }

    const message = cleanText(req.body?.message, 800);
    const update = {
      $set: { status: action },
      $push: { history: { status: action, actorId: req.user.id, message, compatibilityScore: request.compatibilityScore } },
      $unset: { activeKey: 1 },
    };
    let updatedRequest;
    try {
      updatedRequest = await RoommateRequest.findOneAndUpdate(
        { _id: request._id, status: "pending" },
        update,
        { new: true, runValidators: true },
      );
    } catch (error) {
      if (acceptedListingId) {
        await CoLivingListing.updateOne({ _id: acceptedListingId, status: "filled" }, { $set: { status: "open" } });
      }
      throw error;
    }
    if (!updatedRequest) {
      if (acceptedListingId) {
        await CoLivingListing.updateOne({ _id: acceptedListingId, status: "filled" }, { $set: { status: "open" } });
      }
      return res.status(409).json({ error: "This request changed; refresh and try again" });
    }
    if (action === "accepted") {
      await RoommateRequest.updateMany(
        { listingId: request.listingId, _id: { $ne: request._id }, status: "pending" },
        {
          $set: { status: "declined" },
          $unset: { activeKey: 1 },
          $push: { history: { status: "declined", actorId: req.user.id, message: "The room was filled by another roommate request." } },
        },
      );
    }
    await recordAudit(req.user.id, `coliving.request.${action}`, "roommate-request", updatedRequest._id);
    await populateRequest(updatedRequest);
    return res.json({ request: updatedRequest });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "This request conflicts with another active request" });
    return next(error);
  }
}
