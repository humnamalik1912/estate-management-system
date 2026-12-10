import AuditLog from "../models/AuditLog.js";
import MaintenanceRequest from "../models/MaintenanceRequest.js";
import Property from "../models/Property.js";
import PropertyVerification from "../models/PropertyVerification.js";
import PropertyVisit from "../models/PropertyVisit.js";

export async function locationInsights(_req, res, next) {
  try {
    const locations = await Property.aggregate([
      { $group: {
        _id: { $ifNull: ["$location", "$address"] },
        propertyCount: { $sum: 1 },
        availableCount: { $sum: { $cond: [{ $eq: ["$status", "available"] }, 1, 0] } },
        averagePrice: { $avg: "$amount" },
        averageMonthlyRent: { $avg: "$monthlyRent" },
        verifiedCount: { $sum: { $cond: [{ $eq: ["$verificationStatus", "verified"] }, 1, 0] } },
      } },
      { $sort: { propertyCount: -1, _id: 1 } },
      { $limit: 100 },
      { $project: {
        _id: 0,
        location: "$_id",
        propertyCount: 1,
        availableCount: 1,
        averagePrice: { $round: ["$averagePrice", 0] },
        averageMonthlyRent: { $round: ["$averageMonthlyRent", 0] },
        verifiedCount: 1,
      } },
    ]);
    return res.json(locations);
  } catch (error) {
    return next(error);
  }
}

export async function dashboardAnalytics(_req, res, next) {
  try {
    const [properties, verifications, maintenance, visits] = await Promise.all([
      Property.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      PropertyVerification.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      MaintenanceRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      PropertyVisit.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const counts = (items) => Object.fromEntries(items.map(({ _id, count }) => [_id, count]));
    return res.json({
      properties: counts(properties),
      verifications: counts(verifications),
      maintenance: counts(maintenance),
      visits: counts(visits),
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const logs = await AuditLog.find()
      .populate("actorId", "name email accountType")
      .sort({ createdAt: -1 })
      .limit(limit);
    return res.json(logs);
  } catch (error) {
    return next(error);
  }
}
