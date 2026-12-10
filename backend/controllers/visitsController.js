import mongoose from "mongoose";
import Property from "../models/Property.js";
import PropertyAvailability from "../models/PropertyAvailability.js";
import PropertyVisit from "../models/PropertyVisit.js";
import { recordAudit } from "../services/audit.js";

const TIME_SLOTS = ["Morning", "Afternoon", "Evening"];

function isFutureDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    && value > new Date().toISOString().slice(0, 10);
}

async function availableSlots(propertyId, date) {
  const availability = await PropertyAvailability.findOne({ propertyId, date }).select("slots");
  return availability ? availability.slots : TIME_SLOTS;
}

export async function getAvailability(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.propertyId) || !isFutureDate(req.query.date)) {
      return res.status(400).json({ error: "Choose a valid property and future date" });
    }
    if (!await Property.exists({ _id: req.params.propertyId, status: "available" })) {
      return res.status(404).json({ error: "Property not found or unavailable" });
    }
    const slots = await availableSlots(req.params.propertyId, req.query.date);
    const booked = await PropertyVisit.find({
      propertyId: req.params.propertyId,
      visitDate: req.query.date,
      status: { $in: ["requested", "approved", "rescheduled"] },
    }).distinct("timeSlot");
    return res.json({ date: req.query.date, slots: slots.filter((slot) => !booked.includes(slot)) });
  } catch (error) {
    return next(error);
  }
}

export async function setAvailability(req, res, next) {
  try {
    const { propertyId, date, slots } = req.body || {};
    if (!mongoose.isValidObjectId(propertyId) || !isFutureDate(date)
      || !Array.isArray(slots) || slots.some((slot) => !TIME_SLOTS.includes(slot))
      || new Set(slots).size !== slots.length) {
      return res.status(400).json({ error: "Choose a property, a future date, and unique valid time slots" });
    }
    const propertyQuery = { _id: propertyId };
    if (req.user.role !== "admin") propertyQuery.ownerId = req.user.id;
    const property = await Property.findOne(propertyQuery);
    if (!property) return res.status(404).json({ error: "Property not found in your account" });

    const booked = await PropertyVisit.exists({
      propertyId,
      visitDate: date,
      timeSlot: { $nin: slots },
      status: { $in: ["requested", "approved", "rescheduled"] },
    });
    if (booked) return res.status(409).json({ error: "A requested or approved visit already uses a slot you are removing" });

    const availability = await PropertyAvailability.findOneAndUpdate(
      { propertyId, date },
      { $set: { ownerId: property.ownerId, slots } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    await recordAudit(req.user.id, "visit.availability.updated", "property", propertyId, { date, slots });
    return res.json({ availability });
  } catch (error) {
    return next(error);
  }
}

export async function createVisit(req, res, next) {
  try {
    const body = req.body || {};
    const { propertyId, visitDate, timeSlot } = body;
    const contactName = typeof body.contactName === "string" ? body.contactName.trim() : "";
    const contactPhone = typeof body.contactPhone === "string" ? body.contactPhone.trim() : "";
    if (!mongoose.isValidObjectId(propertyId) || !isFutureDate(visitDate) || !TIME_SLOTS.includes(timeSlot)
      || contactName.length < 2 || contactName.length > 100 || contactPhone.length < 7 || contactPhone.length > 24) {
      return res.status(400).json({ error: "Enter a valid future date, available time slot, and contact details" });
    }
    const property = await Property.findOne({ _id: propertyId, status: "available" });
    if (!property) return res.status(404).json({ error: "Property not found or unavailable" });
    if (String(property.ownerId) === req.user.id) return res.status(400).json({ error: "You cannot book a visit to your own property" });
    const slots = await availableSlots(propertyId, visitDate);
    if (!slots.includes(timeSlot)) return res.status(409).json({ error: "That time slot is not available for this date" });

    const visit = await PropertyVisit.create({
      propertyId,
      requesterId: req.user.id,
      ownerId: property.ownerId,
      visitDate,
      timeSlot,
      slotKey: `${propertyId}:${visitDate}:${timeSlot}`,
      contactName,
      contactPhone,
      history: [{ status: "requested", note: "Visit requested", actorId: req.user.id }],
    }).catch((error) => {
      if (error.code === 11000) return null;
      throw error;
    });
    if (!visit) return res.status(409).json({ error: "This property and time slot already has a booking request" });
    await recordAudit(req.user.id, "visit.requested", "property-visit", visit._id, { propertyId });
    await visit.populate("propertyId", "name address");
    return res.status(201).json({ visit });
  } catch (error) {
    return next(error);
  }
}

export async function listVisits(req, res, next) {
  try {
    const query = req.user.role === "admin"
      ? {}
      : { $or: [{ requesterId: req.user.id }, { ownerId: req.user.id }] };
    const visits = await PropertyVisit.find(query)
      .populate("propertyId", "name address")
      .populate("requesterId", "name email phone")
      .populate("ownerId", "name email")
      .sort({ visitDate: 1, timeSlot: 1 });
    return res.json(visits);
  } catch (error) {
    return next(error);
  }
}

export async function reviewVisit(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Visit request not found" });
    const body = req.body || {};
    const status = body.status;
    const remarks = typeof body.remarks === "string" ? body.remarks.trim() : "";
    if (!["approved", "rejected", "rescheduled"].includes(status) || remarks.length > 500) {
      return res.status(400).json({ error: "Choose an approval decision and remarks shorter than 500 characters" });
    }
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.ownerId = req.user.id;
    const visit = await PropertyVisit.findOne(query);
    if (!visit) return res.status(404).json({ error: "Visit request not found" });
    if (["rejected", "cancelled"].includes(visit.status)) return res.status(409).json({ error: "This visit request is no longer active" });

    if (status === "rescheduled") {
      const { visitDate, timeSlot } = body;
      if (!isFutureDate(visitDate) || !TIME_SLOTS.includes(timeSlot)) {
        return res.status(400).json({ error: "Choose a valid future date and time slot" });
      }
      const property = await Property.findById(visit.propertyId).select("status");
      if (!property || property.status !== "available") return res.status(409).json({ error: "This property is not available for visits" });
      const slots = await availableSlots(visit.propertyId, visitDate);
      if (!slots.includes(timeSlot)) return res.status(409).json({ error: "That time slot is not available for this date" });
      visit.visitDate = visitDate;
      visit.timeSlot = timeSlot;
      visit.slotKey = `${visit.propertyId}:${visitDate}:${timeSlot}`;
    } else if (status === "rejected") {
      visit.slotKey = undefined;
      if (!remarks) return res.status(400).json({ error: "Add a reason when rejecting a visit request" });
    }
    visit.status = status;
    visit.remarks = remarks;
    visit.history.push({ status, note: remarks || `Visit ${status}`, actorId: req.user.id });
    await visit.save();
    await recordAudit(req.user.id, `visit.${status}`, "property-visit", visit._id);
    await visit.populate(["propertyId", "requesterId", "ownerId"]);
    return res.json({ visit });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "The selected time slot has already been booked" });
    return next(error);
  }
}

export async function cancelVisit(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Visit request not found" });
    const visit = await PropertyVisit.findOne({ _id: req.params.id, requesterId: req.user.id });
    if (!visit) return res.status(404).json({ error: "Visit request not found" });
    if (!["requested", "approved", "rescheduled"].includes(visit.status)) {
      return res.status(409).json({ error: "This visit request cannot be cancelled" });
    }
    visit.status = "cancelled";
    visit.slotKey = undefined;
    visit.history.push({ status: "cancelled", note: "Cancelled by requester", actorId: req.user.id });
    await visit.save();
    await recordAudit(req.user.id, "visit.cancelled", "property-visit", visit._id);
    return res.json({ visit });
  } catch (error) {
    return next(error);
  }
}
