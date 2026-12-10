import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import MaintenanceRequest from "../models/MaintenanceRequest.js";
import MovingPlan from "../models/MovingPlan.js";
import { CoLivingListing, RoommateRequest } from "../models/CoLiving.js";
import Property from "../models/Property.js";
import PropertyAuction from "../models/PropertyAuction.js";
import { ExchangeProposal, PropertyExchange } from "../models/PropertyExchange.js";
import PropertyVisit from "../models/PropertyVisit.js";

const ownerId = new mongoose.Types.ObjectId();
const propertyId = new mongoose.Types.ObjectId();

test("property validation rejects unsupported types and negative pricing", () => {
  const valid = new Property({
    name: "Family home",
    address: "DHA Phase 6, Karachi",
    location: "DHA Phase 6, Karachi",
    ownerId,
    amount: 25000000,
    transactionType: "Buy",
  });
  assert.equal(valid.validateSync(), undefined);

  const invalid = new Property({
    name: "Family home",
    address: "DHA Phase 6, Karachi",
    ownerId,
    amount: -1,
    type: "Penthouse",
  });
  assert.ok(invalid.validateSync());
});

test("maintenance requests and visits enforce their required ownership and workflow fields", () => {
  const request = new MaintenanceRequest({
    propertyId,
    tenantId: ownerId,
    category: "Plumbing",
    description: "There is a leak under the kitchen sink.",
  });
  assert.equal(request.validateSync(), undefined);
  assert.ok(new MaintenanceRequest({ category: "Other", description: "Short" }).validateSync());

  const visit = new PropertyVisit({
    propertyId,
    requesterId: ownerId,
    ownerId,
    visitDate: "2099-12-10",
    timeSlot: "Morning",
    contactName: "Sam Example",
    contactPhone: "+923001234567",
    slotKey: `${propertyId}:2099-12-10:Morning`,
  });
  assert.equal(visit.validateSync(), undefined);
  assert.ok(new PropertyVisit({ propertyId, visitDate: "yesterday" }).validateSync());
});

test("exchange listings and proposals validate ownership links, terms, and workflow status", () => {
  const listing = new PropertyExchange({
    propertyId,
    ownerId,
    desiredDescription: "A two-bedroom apartment near central Lahore.",
    desiredType: "Apartment",
  });
  assert.equal(listing.validateSync(), undefined);
  assert.ok(new PropertyExchange({
    propertyId,
    ownerId,
    desiredDescription: "Short",
    desiredType: "Unknown",
  }).validateSync());

  const proposal = new ExchangeProposal({
    listingId: propertyId,
    ownerId,
    proposerId: new mongoose.Types.ObjectId(),
    offeredPropertyDescription: "A family home in a quiet neighborhood.",
    cashAdjustment: 1000000,
    message: "I would like to discuss this exchange with you.",
    activeKey: `${propertyId}:proposer`,
  });
  assert.equal(proposal.validateSync(), undefined);
  assert.ok(new ExchangeProposal({
    listingId: propertyId,
    ownerId,
    proposerId: ownerId,
    offeredPropertyDescription: "Short",
    cashAdjustment: -1,
    message: "Short",
    status: "unknown",
  }).validateSync());
});

test("co-living listings and roommate requests validate private matching preferences", () => {
  const listing = new CoLivingListing({
    hostId: ownerId,
    title: "Bright private room in Lahore",
    description: "A furnished room with access to a shared kitchen and living area.",
    location: "Gulberg, Lahore",
    monthlyRent: 45000,
    accommodationType: "Private room",
    preferences: { pets: "no", routine: "early" },
  });
  assert.equal(listing.validateSync(), undefined);
  assert.ok(new CoLivingListing({
    hostId: ownerId,
    title: "Room",
    description: "Short",
    location: "Lahore",
    monthlyRent: -1,
    accommodationType: "Unknown",
  }).validateSync());

  const request = new RoommateRequest({
    listingId: propertyId,
    hostId: ownerId,
    requesterId: new mongoose.Types.ObjectId(),
    message: "I am looking for a calm place near my workplace.",
    lifestyle: { pets: "no", routine: "early" },
    compatibilityScore: 80,
  });
  assert.equal(request.validateSync(), undefined);
  assert.ok(new RoommateRequest({
    listingId: propertyId,
    hostId: ownerId,
    requesterId: ownerId,
    message: "Short",
    lifestyle: { pets: "unknown" },
    compatibilityScore: 110,
  }).validateSync());
});

test("property auctions validate prices, owner, dates, and bid history", () => {
  const auction = new PropertyAuction({
    propertyId,
    ownerId,
    startingPrice: 10000000,
    minimumIncrement: 250000,
    startsAt: "2099-12-01",
    closesAt: "2099-12-10",
  });

  test("moving plans validate route, date, expense estimates, and checklist tasks", () => {
    const plan = new MovingPlan({
      userId: ownerId,
      title: "Move to a new home",
      movingDate: "2099-12-10",
      origin: "Gulberg, Lahore",
      destination: "DHA, Lahore",
      estimatedExpenses: { packing: 12000, transport: 45000, utilities: 8000, other: 5000 },
      checklist: [{ title: "Book the moving truck" }],
    });
    assert.equal(plan.validateSync(), undefined);
    assert.ok(new MovingPlan({
      userId: ownerId,
      title: "Move",
      movingDate: "yesterday",
      origin: "A",
      destination: "B",
      estimatedExpenses: { transport: -1 },
      checklist: [{ title: "" }],
    }).validateSync());
  });
  assert.equal(auction.validateSync(), undefined);
  assert.ok(new PropertyAuction({
    propertyId,
    ownerId,
    startingPrice: -1,
    minimumIncrement: 0,
    startsAt: "invalid",
    closesAt: "invalid",
    status: "unknown",
  }).validateSync());
});
