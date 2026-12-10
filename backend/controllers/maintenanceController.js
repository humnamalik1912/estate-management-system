import mongoose from "mongoose";
import MaintenanceRequest from "../models/MaintenanceRequest.js";
import Property from "../models/Property.js";
import User from "../models/User.js";
import { recordAudit } from "../services/audit.js";
import { deletePrivateFile, savePrivateFile, streamPrivateFile } from "../services/privateFiles.js";
import { hasValidFileSignature } from "../middleware/uploads.js";

const CATEGORIES = ["Water Leakage", "Electricity", "Plumbing", "General Maintenance"];
const STATUSES = ["pending", "in_progress", "resolved"];

async function accessQuery(user) {
  if (user.role === "admin" || user.role === "maintenance") return {};
  const ownedProperties = await Property.find({ ownerId: user.id }).distinct("_id");
  return { $or: [{ tenantId: user.id }, { propertyId: { $in: ownedProperties } }] };
}

export async function createMaintenanceRequest(req, res, next) {
  const savedFiles = [];
  try {
    const propertyId = req.body?.propertyId;
    const category = req.body?.category;
    const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
    if (!mongoose.isValidObjectId(propertyId) || !CATEGORIES.includes(category)
      || description.length < 10 || description.length > 2000) {
      return res.status(400).json({ error: "Select a property and category, and enter a 10–2000 character description" });
    }
    if ((req.files || []).some((file) => !hasValidFileSignature(file))) {
      return res.status(400).json({ error: "One or more attachments are not valid JPEG or PNG images" });
    }
    const property = await Property.findOne({
      _id: propertyId,
      $or: [{ ownerId: req.user.id }, { tenantIds: req.user.id }],
    });
    if (!property) return res.status(404).json({ error: "Property is not assigned to your account" });

    for (const file of req.files || []) {
      savedFiles.push(await savePrivateFile(file, {
        purpose: "maintenance-image",
        ownerId: req.user.id,
        propertyId: String(property._id),
        mediaType: file.mimetype,
      }));
    }
    const request = await MaintenanceRequest.create({
      propertyId: property._id,
      tenantId: req.user.id,
      category,
      description,
      imageIds: savedFiles,
      imageTypes: (req.files || []).map((file) => file.mimetype),
      history: [{ status: "pending", note: "Request submitted", actorId: req.user.id }],
    });
    await recordAudit(req.user.id, "maintenance.created", "maintenance-request", request._id, { category });
    await request.populate("propertyId", "name address");
    return res.status(201).json({ request });
  } catch (error) {
    const cleanupResults = await Promise.allSettled(savedFiles.map((fileId) => deletePrivateFile(fileId)));
    const cleanupError = cleanupResults.find((result) => result.status === "rejected");
    return next(cleanupError
      ? new AggregateError([error, cleanupError.reason], "Maintenance request failed and uploaded files could not all be removed")
      : error);
  }
}

export async function listMaintenanceRequests(req, res, next) {
  try {
    const requests = await MaintenanceRequest.find(await accessQuery(req.user))
      .populate("propertyId", "name address")
      .populate("tenantId", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });
    return res.json(requests);
  } catch (error) {
    return next(error);
  }
}

export async function updateMaintenanceRequest(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Maintenance request not found" });
    const status = req.body?.status;
    const resolutionNotes = typeof req.body?.resolutionNotes === "string" ? req.body.resolutionNotes.trim() : "";
    const assignedTo = req.body?.assignedTo;
    if (!STATUSES.includes(status) || resolutionNotes.length > 1000) {
      return res.status(400).json({ error: "Choose a valid status and keep resolution notes under 1000 characters" });
    }
    const request = await MaintenanceRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "Maintenance request not found" });
    if (assignedTo) {
      if (!mongoose.isValidObjectId(assignedTo)) return res.status(400).json({ error: "Select a valid maintenance staff member" });
      const staff = await User.findOne({ _id: assignedTo, accountType: "maintenance" }).select("_id");
      if (!staff) return res.status(400).json({ error: "The assignee must have a maintenance staff account" });
      request.assignedTo = staff._id;
    }
    request.status = status;
    request.resolutionNotes = resolutionNotes;
    request.history.push({
      status,
      note: resolutionNotes || (assignedTo ? "Request assigned to maintenance staff" : "Status updated"),
      actorId: req.user.id,
    });
    await request.save();
    await recordAudit(req.user.id, `maintenance.${status}`, "maintenance-request", request._id, {
      assignedTo: assignedTo || null,
    });
    await request.populate(["propertyId", "tenantId", "assignedTo"]);
    return res.json({ request });
  } catch (error) {
    return next(error);
  }
}

export async function downloadMaintenanceImage(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.imageId)) {
      return res.status(404).json({ error: "Attachment not found" });
    }
    const query = { _id: req.params.id };
    if (req.user.role !== "admin" && req.user.role !== "maintenance") {
      query.$or = [{ tenantId: req.user.id }, { propertyId: { $in: await Property.find({ ownerId: req.user.id }).distinct("_id") } }];
    }
    const request = await MaintenanceRequest.findOne(query).select("imageIds imageTypes");
    const imageIndex = request?.imageIds.findIndex((id) => String(id) === req.params.imageId) ?? -1;
    if (!request || imageIndex < 0) {
      return res.status(404).json({ error: "Attachment not found" });
    }
    return streamPrivateFile(new mongoose.Types.ObjectId(req.params.imageId), res, next, {
      mimeType: request.imageTypes[imageIndex],
      filename: "maintenance-image",
    });
  } catch (error) {
    return next(error);
  }
}

export async function maintenanceSummary(_req, res, next) {
  try {
    const counts = await MaintenanceRequest.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    return res.json({
      pending: counts.find((item) => item._id === "pending")?.count || 0,
      inProgress: counts.find((item) => item._id === "in_progress")?.count || 0,
      resolved: counts.find((item) => item._id === "resolved")?.count || 0,
    });
  } catch (error) {
    return next(error);
  }
}
