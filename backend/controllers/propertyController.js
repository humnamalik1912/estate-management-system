import Property from "../models/Property.js";
import MaintenanceRequest from "../models/MaintenanceRequest.js";
import PropertyAuction from "../models/PropertyAuction.js";
import { PropertyExchange } from "../models/PropertyExchange.js";
import PropertyVerification from "../models/PropertyVerification.js";
import PropertyVisit from "../models/PropertyVisit.js";
import User from "../models/User.js";
import { recordAudit } from "../services/audit.js";

const TYPES = ["House", "Villa", "Apartment", "Commercial"];
const STATUSES = ["available", "occupied", "maintenance"];
const TRANSACTION_TYPES = ["Buy", "Rent"];

function numberField(value, fallback = 0) {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function propertyInput(body, current = {}) {
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const name = typeof source.name === "string" ? source.name.trim() : current.name || "";
  const address = typeof source.address === "string" ? source.address.trim() : current.address || "";
  const location = typeof source.location === "string" ? source.location.trim() : current.location || address;
  const description = typeof source.description === "string" ? source.description.trim() : current.description || "";
  const monthlyRent = numberField(source.monthlyRent, current.monthlyRent);
  const amount = numberField(source.amount, current.amount);
  const bedrooms = numberField(source.bedrooms, current.bedrooms);
  const bathrooms = numberField(source.bathrooms, current.bathrooms);
  const area = numberField(source.area, current.area);
  const type = source.type ?? current.type ?? "House";
  const status = source.status ?? current.status ?? "available";
  const transactionType = source.transactionType ?? current.transactionType ?? "Buy";

  if (
    !name || name.length > 120 || !address || address.length > 240
    || !location || location.length > 240 || description.length > 1200
    || ![monthlyRent, amount, bedrooms, bathrooms, area].every(Number.isFinite)
    || monthlyRent < 0 || amount < 0 || bedrooms < 0 || bedrooms > 30
    || bathrooms < 0 || bathrooms > 30 || area < 0
    || (transactionType === "Buy" && amount <= 0)
    || (transactionType === "Rent" && monthlyRent <= 0)
    || !TYPES.includes(type) || !STATUSES.includes(status) || !TRANSACTION_TYPES.includes(transactionType)
  ) return null;

  return { name, address, location, type, status, transactionType, monthlyRent, amount, bedrooms, bathrooms, area, description };
}

export async function listProperties(_req, res, next) {
  try {
    const properties = await Property.find()
      .select("-ownerId -tenantIds")
      .sort({ createdAt: -1 });
    return res.json(properties.map((property) => ({
      ...property.toObject(),
      id: String(property._id),
      verified: property.verificationStatus === "verified",
    })));
  } catch (error) {
    return next(error);
  }
}

export async function listMyProperties(req, res, next) {
  try {
    const query = req.user.role === "admin" ? {} : { ownerId: req.user.id };
    const properties = await Property.find(query).populate("ownerId", "name email").sort({ createdAt: -1 });
    return res.json(properties);
  } catch (error) {
    return next(error);
  }
}

export async function createProperty(req, res, next) {
  try {
    const input = propertyInput(req.body);
    if (!input) return res.status(400).json({ error: "Enter valid property details" });
    const property = await Property.create({ ...input, ownerId: req.user.id });
    await recordAudit(req.user.id, "property.created", "property", property._id);
    return res.status(201).json({ property });
  } catch (error) {
    return next(error);
  }
}

export async function updateProperty(req, res, next) {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.ownerId = req.user.id;
    const property = await Property.findOne(query);
    if (!property) return res.status(404).json({ error: "Property not found in your account" });
    if (property.verificationStatus === "verified") {
      return res.status(409).json({ error: "Verified listings cannot be edited until verification is revoked" });
    }
    const input = propertyInput(req.body, property);
    if (!input) return res.status(400).json({ error: "Enter valid property details" });
    if (input.status !== property.status && input.status !== "available"
      && await PropertyAuction.exists({ propertyId: property._id, status: { $in: ["scheduled", "live"] } })) {
      return res.status(409).json({ error: "An active auction must be cancelled before changing this property status" });
    }
    Object.assign(property, input);
    await property.save();
    await recordAudit(req.user.id, "property.updated", "property", property._id);
    return res.json({ property });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProperty(req, res, next) {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.ownerId = req.user.id;
    const property = await Property.findOne(query);
    if (!property) return res.status(404).json({ error: "Property not found in your account" });
    const references = await Promise.all([
      PropertyVerification.exists({ propertyId: property._id }),
      MaintenanceRequest.exists({ propertyId: property._id }),
      PropertyVisit.exists({ propertyId: property._id }),
      PropertyExchange.exists({ propertyId: property._id }),
      PropertyAuction.exists({ propertyId: property._id }),
    ]);
    if (references.some(Boolean)) return res.status(409).json({ error: "This property has history and cannot be deleted" });
    await property.deleteOne();
    await recordAudit(req.user.id, "property.deleted", "property", property._id);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export async function assignTenant(req, res, next) {
  try {
    const property = await Property.findById(req.params.id).select("tenantIds");
    if (!property) return res.status(404).json({ error: "Property not found" });
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const enabled = req.body?.enabled;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof enabled !== "boolean") {
      return res.status(400).json({ error: "Enter a valid tenant email and assignment action" });
    }
    const tenant = await User.findOne({ email, accountType: "customer" }).select("_id");
    if (!tenant) return res.status(404).json({ error: "Customer account not found" });
    if (enabled) {
      await Property.updateOne({ _id: property._id }, { $addToSet: { tenantIds: tenant._id } });
    } else {
      await Property.updateOne({ _id: property._id }, { $pull: { tenantIds: tenant._id } });
    }
    await recordAudit(req.user.id, enabled ? "property.tenant.assigned" : "property.tenant.unassigned", "property", property._id, { tenantId: String(tenant._id) });
    return res.json({ propertyId: String(property._id), tenantId: String(tenant._id), assigned: enabled });
  } catch (error) {
    return next(error);
  }
}
