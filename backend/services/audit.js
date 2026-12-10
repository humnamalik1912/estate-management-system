import AuditLog from "../models/AuditLog.js";

export function recordAudit(actorId, action, entityType, entityId, details = {}) {
  return AuditLog.create({ actorId, action, entityType, entityId: String(entityId), details });
}
