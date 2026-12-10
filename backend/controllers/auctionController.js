import mongoose from "mongoose";
import Property from "../models/Property.js";
import PropertyAuction from "../models/PropertyAuction.js";
import { auctionStatusAt, minimumPermittedBid } from "../services/auctionRules.js";
import { recordAudit } from "../services/audit.js";

const MAX_BIDS_PER_AUCTION = 4000;

function publicAuction(auction, includeHistory = false) {
  const record = auction.toObject();
  const { highestBidderId, activeKey, bidHistory = [], ...publicRecord } = record;
  return {
    ...publicRecord,
    minimumBid: minimumPermittedBid(auction),
    bidHistory: includeHistory
      ? bidHistory.slice(-100).map((bid, index) => ({
        bidNumber: Math.max(1, bidHistory.length - 99) + index,
        amount: bid.amount,
        createdAt: bid.createdAt,
      }))
      : undefined,
  };
}

export async function settleAuctions(now = new Date()) {
  await Promise.all([
    PropertyAuction.updateMany(
      { status: "scheduled", closesAt: { $lte: now } },
      { $set: { status: "closed" }, $unset: { activeKey: 1 } },
    ),
    PropertyAuction.updateMany(
      { status: "live", closesAt: { $lte: now } },
      { $set: { status: "closed" }, $unset: { activeKey: 1 } },
    ),
    PropertyAuction.updateMany(
      { status: "scheduled", startsAt: { $lte: now }, closesAt: { $gt: now } },
      { $set: { status: "live" } },
    ),
  ]);
}

export async function listAuctions(_req, res, next) {
  try {
    await settleAuctions();
    const auctions = await PropertyAuction.find({ status: { $in: ["scheduled", "live", "closed"] } })
      .populate("propertyId", "name address location type transactionType bedrooms bathrooms area description verificationStatus")
      .populate("ownerId", "name")
      .sort({ status: 1, closesAt: 1 })
      .limit(100);
    return res.json(auctions.map((auction) => publicAuction(auction)));
  } catch (error) {
    return next(error);
  }
}

export async function listMyAuctions(req, res, next) {
  try {
    await settleAuctions();
    const query = req.user.role === "admin" ? {} : { ownerId: req.user.id };
    const auctions = await PropertyAuction.find(query)
      .populate("propertyId", "name address location type transactionType amount")
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json(auctions.map((auction) => publicAuction(auction, true)));
  } catch (error) {
    return next(error);
  }
}

export async function getAuction(req, res, next) {
  try {
    await settleAuctions();
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Auction not found" });
    const auction = await PropertyAuction.findById(req.params.id)
      .populate("propertyId", "name address location type transactionType amount bedrooms bathrooms area description verificationStatus")
      .populate("ownerId", "name");
    if (!auction || auction.status === "cancelled") return res.status(404).json({ error: "Auction not found" });
    return res.json({ auction: publicAuction(auction, true) });
  } catch (error) {
    return next(error);
  }
}

export async function createAuction(req, res, next) {
  try {
    const body = req.body || {};
    const now = new Date();
    const { propertyId } = body;
    const startingPrice = Number(body.startingPrice);
    const minimumIncrement = Number(body.minimumIncrement);
    const startsAt = body.startsAt ? new Date(body.startsAt) : now;
    const closesAt = new Date(body.closesAt);
    if (!mongoose.isValidObjectId(propertyId) || !Number.isInteger(startingPrice) || startingPrice < 1
      || startingPrice > 2000000000 || !Number.isInteger(minimumIncrement) || minimumIncrement < 1
      || minimumIncrement > 2000000000 || Number.isNaN(startsAt.getTime()) || Number.isNaN(closesAt.getTime())
      || startsAt < now || closesAt <= startsAt) {
      return res.status(400).json({ error: "Enter a property, valid starting price, bid increment, and future closing time" });
    }

    const propertyQuery = { _id: propertyId, status: "available" };
    if (req.user.role !== "admin") propertyQuery.ownerId = req.user.id;
    const property = await Property.findOne(propertyQuery);
    if (!property || !property.ownerId) return res.status(404).json({ error: "Choose an available property owned by your account" });
    const auction = await PropertyAuction.create({
      propertyId: property._id,
      activeKey: String(property._id),
      ownerId: property.ownerId,
      startingPrice,
      minimumIncrement,
      startsAt,
      closesAt,
      status: startsAt > now ? "scheduled" : "live",
    });
    await recordAudit(req.user.id, "auction.created", "property-auction", auction._id);
    await auction.populate([
      { path: "propertyId", select: "name address location type transactionType bedrooms bathrooms area description verificationStatus" },
      { path: "ownerId", select: "name" },
    ]);
    return res.status(201).json({ auction: publicAuction(auction, true) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "This property already has an active auction" });
    return next(error);
  }
}

export async function placeBid(req, res, next) {
  try {
    await settleAuctions();
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Auction not found" });
    const auction = await PropertyAuction.findById(req.params.id);
    if (!auction || auction.status === "cancelled") return res.status(404).json({ error: "Auction not found" });
    const state = auctionStatusAt(auction);
    if (state === "closed") {
      if (auction.status !== "closed") await PropertyAuction.updateOne(
        { _id: auction._id, status: auction.status },
        { $set: { status: "closed" }, $unset: { activeKey: 1 } },
      );
      return res.status(409).json({ error: "This auction has closed" });
    }
    if (state === "scheduled") return res.status(409).json({ error: "Bidding has not started yet" });
    if (String(auction.ownerId) === req.user.id) return res.status(403).json({ error: "You cannot bid on your own property" });
    if (auction.bidHistory.length >= MAX_BIDS_PER_AUCTION) {
      return res.status(409).json({ error: "This auction has reached its bid-history limit" });
    }

    const amount = Number(req.body?.amount);
    const minimumBid = minimumPermittedBid(auction);
    if (!Number.isInteger(amount) || amount > 2000000000 || amount < minimumBid) {
      return res.status(400).json({ error: `Your bid must be at least PKR ${minimumBid.toLocaleString("en-PK")}` });
    }
    const now = new Date();
    const updated = await PropertyAuction.findOneAndUpdate(
      {
        _id: auction._id,
        status: "live",
        startsAt: { $lte: now },
        closesAt: { $gt: now },
        currentHighestBid: auction.currentHighestBid,
      },
      {
        $set: { currentHighestBid: amount, highestBidderId: req.user.id },
        $push: { bidHistory: { bidderId: req.user.id, amount, createdAt: now } },
      },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(409).json({ error: "Another bid was placed or the auction closed. Refresh and try again." });
    await recordAudit(req.user.id, "auction.bid.placed", "property-auction", auction._id);
    return res.status(201).json({ auction: publicAuction(updated, true) });
  } catch (error) {
    return next(error);
  }
}

export async function cancelAuction(req, res, next) {
  try {
    await settleAuctions();
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Auction not found" });
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.ownerId = req.user.id;
    const auction = await PropertyAuction.findOne(query);
    if (!auction) return res.status(404).json({ error: "Auction not found in your account" });
    if (!["scheduled", "live"].includes(auction.status) || auction.bidHistory.length > 0) {
      return res.status(409).json({ error: "Only an auction with no bids can be cancelled" });
    }
    const updated = await PropertyAuction.findOneAndUpdate(
      { _id: auction._id, status: auction.status, bidHistory: { $size: 0 } },
      { $set: { status: "cancelled" }, $unset: { activeKey: 1 } },
      { new: true },
    );
    if (!updated) return res.status(409).json({ error: "A bid was placed; this auction cannot be cancelled" });
    await recordAudit(req.user.id, "auction.cancelled", "property-auction", updated._id);
    return res.json({ auction: publicAuction(updated) });
  } catch (error) {
    return next(error);
  }
}
