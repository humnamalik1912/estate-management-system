import mongoose from "mongoose";
import Property from "../models/Property.js";
import { ExchangeProposal, PropertyExchange } from "../models/PropertyExchange.js";
import { recordAudit } from "../services/audit.js";

const TYPES = ["Any", "House", "Villa", "Apartment", "Commercial"];
const LISTING_STATUSES = ["open", "paused", "withdrawn"];
const PROPOSAL_STATUSES = ["countered", "accepted", "rejected", "withdrawn"];

function text(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cashAmount(value) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) && amount >= 0 && amount <= 2000000000 ? amount : null;
}

function canManageListing(user, listing) {
  return user.role === "admin" || String(listing.ownerId) === user.id;
}

async function populateProposal(proposal) {
  await proposal.populate([
    { path: "listingId", populate: { path: "propertyId", select: "name address location type amount monthlyRent" } },
    { path: "ownerId", select: "name" },
    { path: "proposerId", select: "name" },
    { path: "offeredPropertyId", select: "name address location type amount monthlyRent" },
  ]);
  return proposal;
}

export async function listExchangeListings(_req, res, next) {
  try {
    const listings = await PropertyExchange.find({ status: "open" })
      .populate("propertyId", "name address location type transactionType amount monthlyRent bedrooms bathrooms area description verificationStatus")
      .populate("ownerId", "name")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json(listings);
  } catch (error) {
    return next(error);
  }
}

export async function listMyExchangeListings(req, res, next) {
  try {
    const query = req.user.role === "admin" ? {} : { ownerId: req.user.id };
    const listings = await PropertyExchange.find(query)
      .populate("propertyId", "name address location type amount monthlyRent")
      .sort({ createdAt: -1 });
    return res.json(listings);
  } catch (error) {
    return next(error);
  }
}

export async function createExchangeListing(req, res, next) {
  try {
    const { propertyId, desiredType } = req.body || {};
    const desiredDescription = text(req.body?.desiredDescription, 800);
    const desiredLocation = text(req.body?.desiredLocation, 240);
    if (!mongoose.isValidObjectId(propertyId) || !TYPES.includes(desiredType)
      || desiredDescription.length < 10 || desiredDescription.length > 800) {
      return res.status(400).json({ error: "Select your property and describe what you want to exchange for" });
    }

    const property = await Property.findOne({ _id: propertyId, ownerId: req.user.id, status: "available" });
    if (!property) return res.status(404).json({ error: "Choose an available property owned by your account" });
    const listing = await PropertyExchange.create({
      propertyId: property._id,
      ownerId: req.user.id,
      desiredDescription,
      desiredLocation,
      desiredType,
    });
    await recordAudit(req.user.id, "exchange.listing.created", "property-exchange", listing._id);
    await listing.populate([
      { path: "propertyId", select: "name address location type transactionType amount monthlyRent bedrooms bathrooms area verificationStatus" },
      { path: "ownerId", select: "name" },
    ]);
    return res.status(201).json({ listing });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "This property already has an exchange listing" });
    return next(error);
  }
}

export async function updateExchangeListing(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Exchange listing not found" });
    const status = req.body?.status;
    if (!LISTING_STATUSES.includes(status)) return res.status(400).json({ error: "Choose open, paused, or withdrawn" });

    const listing = await PropertyExchange.findById(req.params.id);
    if (!listing || !canManageListing(req.user, listing)) return res.status(404).json({ error: "Exchange listing not found" });
    if (listing.status === "completed") {
      return res.status(409).json({ error: "This exchange listing has already been completed" });
    }
    if (status === "open" && !["paused", "withdrawn"].includes(listing.status)) {
      return res.status(409).json({ error: "Only paused or withdrawn listings can be reopened" });
    }
    const updated = await PropertyExchange.findOneAndUpdate(
      { _id: listing._id, status: listing.status },
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(409).json({ error: "This exchange listing changed; refresh and try again" });
    await recordAudit(req.user.id, `exchange.listing.${status}`, "property-exchange", updated._id);
    return res.json({ listing: updated });
  } catch (error) {
    return next(error);
  }
}

export async function createExchangeProposal(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Exchange listing not found" });
    const listing = await PropertyExchange.findOne({ _id: req.params.id, status: "open" });
    if (!listing) return res.status(404).json({ error: "Exchange listing is not available" });
    if (String(listing.ownerId) === req.user.id) return res.status(400).json({ error: "You cannot propose an exchange on your own listing" });

    const offeredPropertyDescription = text(req.body?.offeredPropertyDescription, 500);
    const message = text(req.body?.message, 800);
    const cashAdjustment = cashAmount(req.body?.cashAdjustment);
    const offeredPropertyId = req.body?.offeredPropertyId || null;
    if (offeredPropertyDescription.length < 10 || message.length < 10 || cashAdjustment === null
      || (offeredPropertyId && !mongoose.isValidObjectId(offeredPropertyId))) {
      return res.status(400).json({ error: "Enter the property you are offering, a message, and a valid cash adjustment" });
    }
    if (offeredPropertyId) {
      const offeredProperty = await Property.findOne({
        _id: offeredPropertyId,
        ownerId: req.user.id,
        status: "available",
      }).select("_id");
      if (!offeredProperty) return res.status(404).json({ error: "The offered listing must be available and owned by your account" });
      if (String(offeredProperty._id) === String(listing.propertyId)) {
        return res.status(400).json({ error: "You cannot offer the same property being exchanged" });
      }
    }

    const proposal = await ExchangeProposal.create({
      listingId: listing._id,
      ownerId: listing.ownerId,
      proposerId: req.user.id,
      offeredPropertyId,
      offeredPropertyDescription,
      cashAdjustment,
      message,
      activeKey: `${listing._id}:${req.user.id}`,
      history: [{
        status: "pending",
        actorId: req.user.id,
        message,
        offeredPropertyId,
        offeredPropertyDescription,
        cashAdjustment,
      }],
    });
    await recordAudit(req.user.id, "exchange.proposal.created", "exchange-proposal", proposal._id);
    await populateProposal(proposal);
    return res.status(201).json({ proposal });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "You already have an active proposal for this listing" });
    return next(error);
  }
}

export async function listMyExchangeProposals(req, res, next) {
  try {
    const query = req.user.role === "admin"
      ? {}
      : { $or: [{ proposerId: req.user.id }, { ownerId: req.user.id }] };
    const proposals = await ExchangeProposal.find(query).sort({ updatedAt: -1 }).limit(200);
    await Promise.all(proposals.map(populateProposal));
    return res.json(proposals);
  } catch (error) {
    return next(error);
  }
}

export async function listListingProposals(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Exchange listing not found" });
    const listing = await PropertyExchange.findById(req.params.id);
    if (!listing || !canManageListing(req.user, listing)) return res.status(404).json({ error: "Exchange listing not found" });
    const proposals = await ExchangeProposal.find({ listingId: listing._id }).sort({ createdAt: -1 });
    await Promise.all(proposals.map(populateProposal));
    return res.json(proposals);
  } catch (error) {
    return next(error);
  }
}

export async function updateExchangeProposal(req, res, next) {
  let acceptedListingId = null;
  try {
    if (!mongoose.isValidObjectId(req.params.proposalId)) return res.status(404).json({ error: "Exchange proposal not found" });
    const proposal = await ExchangeProposal.findById(req.params.proposalId);
    if (!proposal) return res.status(404).json({ error: "Exchange proposal not found" });

    const action = req.body?.status;
    const message = text(req.body?.message, 800);
    const isOwner = String(proposal.ownerId) === req.user.id || req.user.role === "admin";
    const isProposer = String(proposal.proposerId) === req.user.id;
    if (!isOwner && !isProposer) return res.status(404).json({ error: "Exchange proposal not found" });
    if (!PROPOSAL_STATUSES.includes(action)) return res.status(400).json({ error: "Choose a valid proposal action" });

    let offeredPropertyId = proposal.offeredPropertyId;
    let offeredPropertyDescription = proposal.offeredPropertyDescription;
    let cashAdjustment = proposal.cashAdjustment;
    if (action === "withdrawn") {
      if (!isProposer || !["pending", "countered"].includes(proposal.status)) {
        return res.status(409).json({ error: "Only the proposer can withdraw an active proposal" });
      }
    } else if (action === "accepted" && isProposer) {
      if (proposal.status !== "countered") return res.status(409).json({ error: "Only a countered proposal can be accepted by the proposer" });
    } else if (isOwner) {
      if (!["pending", "countered"].includes(proposal.status)) return res.status(409).json({ error: "This proposal is no longer active" });
      if (!["accepted", "rejected", "countered"].includes(action)) {
        return res.status(403).json({ error: "Only the proposer can accept a counter-offer" });
      }
      if (action === "countered") {
        const nextCashAdjustment = req.body?.cashAdjustment === undefined ? cashAdjustment : cashAmount(req.body.cashAdjustment);
        const nextDescription = text(req.body?.offeredPropertyDescription, 500);
        const nextPropertyId = req.body?.offeredPropertyId || offeredPropertyId;
        if (message.length < 10 || nextCashAdjustment === null
          || (nextPropertyId && !mongoose.isValidObjectId(nextPropertyId))
          || (nextDescription && nextDescription.length < 10)) {
          return res.status(400).json({ error: "A counter-offer requires a clear message and valid offer details" });
        }
        if (nextPropertyId) {
          const validProperty = await Property.exists({ _id: nextPropertyId, ownerId: proposal.proposerId, status: "available" });
          if (!validProperty) return res.status(404).json({ error: "The countered property must be available and owned by the proposer" });
        }
        cashAdjustment = nextCashAdjustment;
        offeredPropertyId = nextPropertyId;
        offeredPropertyDescription = nextDescription || offeredPropertyDescription;
      }
      if (action === "rejected" && message.length < 3) {
        return res.status(400).json({ error: "Add a short reason when rejecting a proposal" });
      }
    } else {
      return res.status(403).json({ error: "You do not have permission to change this proposal" });
    }

    if (action === "accepted") {
      const listing = await PropertyExchange.findOneAndUpdate(
        { _id: proposal.listingId, status: "open" },
        { $set: { status: "completed", acceptedProposalId: proposal._id } },
        { new: true },
      );
      if (!listing) return res.status(409).json({ error: "The exchange listing is no longer available" });
      acceptedListingId = listing._id;
    }

    const historyEntry = {
      status: action,
      actorId: req.user.id,
      message,
      offeredPropertyId,
      offeredPropertyDescription,
      cashAdjustment,
    };
    const update = {
      $set: { status: action },
      $push: { history: historyEntry },
    };
    if (["rejected", "withdrawn", "accepted"].includes(action)) update.$unset = { activeKey: 1 };
    if (action === "countered") {
      Object.assign(update.$set, { offeredPropertyId, offeredPropertyDescription, cashAdjustment });
    }
    let updatedProposal;
    try {
      updatedProposal = await ExchangeProposal.findOneAndUpdate(
        { _id: proposal._id, status: proposal.status },
        update,
        { new: true, runValidators: true },
      );
    } catch (error) {
      if (acceptedListingId) {
        await PropertyExchange.updateOne(
          { _id: acceptedListingId, status: "completed", acceptedProposalId: proposal._id },
          { $set: { status: "open" }, $unset: { acceptedProposalId: 1 } },
        );
      }
      throw error;
    }
    if (!updatedProposal) {
      if (acceptedListingId) {
        await PropertyExchange.updateOne(
          { _id: acceptedListingId, status: "completed", acceptedProposalId: proposal._id },
          { $set: { status: "open" }, $unset: { acceptedProposalId: 1 } },
        );
      }
      return res.status(409).json({ error: "This proposal changed; refresh and try again" });
    }
    if (action === "accepted") {
      await ExchangeProposal.updateMany(
        {
          listingId: proposal.listingId,
          _id: { $ne: updatedProposal._id },
          status: { $in: ["pending", "countered"] },
        },
        {
          $set: { status: "rejected" },
          $unset: { activeKey: 1 },
          $push: {
            history: {
              status: "rejected",
              actorId: req.user.id,
              message: "This exchange was completed with another proposal.",
            },
          },
        },
      );
    }
    await recordAudit(req.user.id, `exchange.proposal.${action}`, "exchange-proposal", updatedProposal._id);
    await populateProposal(updatedProposal);
    return res.json({ proposal: updatedProposal });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "This proposal conflicts with another active exchange" });
    return next(error);
  }
}
