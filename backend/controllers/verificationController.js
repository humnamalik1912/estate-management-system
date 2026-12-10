import mongoose from "mongoose";
import Property from "../models/Property.js";
import PropertyVerification from "../models/PropertyVerification.js";
import { recordAudit } from "../services/audit.js";
import { deletePrivateFile, savePrivateFile, streamPrivateFile } from "../services/privateFiles.js";
import { hasValidFileSignature } from "../middleware/uploads.js";

function publicVerification(request) {
  return {
    id: String(request._id),
    property: request.propertyId,
    status: request.status,
    remarks: request.remarks,
    createdAt: request.createdAt,
    reviewedAt: request.reviewedAt,
  };
}

export async function submitVerification(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.body?.propertyId)) {
      return res.status(400).json({ error: "Select a valid property to verify" });
    }
    if (!req.file || !hasValidFileSignature(req.file)) {
      return res.status(400).json({ error: "Upload a valid PDF, JPEG, or PNG ownership document" });
    }
    const property = await Property.findOne({ _id: req.body.propertyId, ownerId: req.user.id });
    if (!property) return res.status(404).json({ error: "Property not found in your account" });
    if (property.verificationStatus === "pending" || property.verificationStatus === "verified") {
      return res.status(409).json({ error: "This property already has a pending or approved verification" });
    }

    const documentId = await savePrivateFile(req.file, {
      purpose: "property-verification",
      ownerId: req.user.id,
      propertyId: String(property._id),
      mediaType: req.file.mimetype,
    });
    let verification;
    try {
      verification = await PropertyVerification.create({
        propertyId: property._id,
        ownerId: req.user.id,
        documentId,
        mimeType: req.file.mimetype,
        status: "pending",
      });
    } catch (error) {
      try {
        await deletePrivateFile(documentId);
      } catch (cleanupError) {
        return next(new AggregateError([error, cleanupError], "Verification failed and uploaded document could not be removed"));
      }
      return next(error);
    }
    property.verificationStatus = "pending";
    await property.save();
    await recordAudit(req.user.id, "verification.submitted", "property", property._id);
    return res.status(201).json({ verification: publicVerification(verification) });
  } catch (error) {
    return next(error);
  }
}

export async function listMyVerifications(req, res, next) {
  try {
    const requests = await PropertyVerification.find({ ownerId: req.user.id })
      .populate("propertyId", "name address")
      .select("-documentId")
      .sort({ createdAt: -1 });
    return res.json(requests);
  } catch (error) {
    return next(error);
  }
}

export async function listAllVerifications(_req, res, next) {
  try {
    const requests = await PropertyVerification.find()
      .populate("propertyId", "name address")
      .populate("ownerId", "name email")
      .select("-documentId")
      .sort({ createdAt: -1 });
    return res.json(requests);
  } catch (error) {
    return next(error);
  }
}

export async function downloadVerificationDocument(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Document not found" });
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.ownerId = req.user.id;
    const verification = await PropertyVerification.findOne(query).select("documentId mimeType");
    if (!verification) return res.status(404).json({ error: "Document not found" });
    return streamPrivateFile(verification.documentId, res, next, {
      mimeType: verification.mimeType,
      filename: "ownership-document",
    });
  } catch (error) {
    return next(error);
  }
}

export async function reviewVerification(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Verification request not found" });
    const status = req.body?.status;
    const remarks = typeof req.body?.remarks === "string" ? req.body.remarks.trim() : "";
    if (!["verified", "rejected"].includes(status) || remarks.length > 1000 || (status === "rejected" && !remarks)) {
      return res.status(400).json({ error: "Choose Verified or Rejected and include a reason when rejecting" });
    }
    const verification = await PropertyVerification.findById(req.params.id);
    if (!verification) return res.status(404).json({ error: "Verification request not found" });
    if (verification.status !== "pending") return res.status(409).json({ error: "This request has already been reviewed" });

    verification.status = status;
    verification.remarks = remarks;
    verification.reviewedBy = req.user.id;
    verification.reviewedAt = new Date();
    await verification.save();
    await Property.updateOne({ _id: verification.propertyId }, { $set: { verificationStatus: status } });
    await recordAudit(req.user.id, `verification.${status}`, "property", verification.propertyId, { remarks });
    return res.json({ verification: publicVerification(verification) });
  } catch (error) {
    return next(error);
  }
}

export async function verificationSummary(_req, res, next) {
  try {
    const [pending, verified, rejected] = await Promise.all([
      PropertyVerification.countDocuments({ status: "pending" }),
      PropertyVerification.countDocuments({ status: "verified" }),
      PropertyVerification.countDocuments({ status: "rejected" }),
    ]);
    return res.json({ pending, verified, rejected });
  } catch (error) {
    return next(error);
  }
}
