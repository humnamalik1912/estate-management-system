import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const BUCKET_NAME = "estatePrivateFiles";

function getBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });
}

export function savePrivateFile(file, metadata) {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(`${randomUUID()}.bin`, {
      metadata,
    });
    stream.once("error", reject);
    stream.once("finish", () => resolve(stream.id));
    stream.end(file.buffer);
  });
}

export function streamPrivateFile(fileId, res, next, { mimeType, filename = "estatehub-private-file" } = {}) {
  const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
  const extensions = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
  const extension = extensions[mimeType];
  const safeFilename = /^[a-z0-9_-]+$/i.test(filename) ? filename : "estatehub-private-file";
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Disposition": `attachment; filename="${safeFilename}${extension ? `.${extension}` : ""}"`,
    "Content-Type": allowedTypes.has(mimeType) ? mimeType : "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });
  const stream = getBucket().openDownloadStream(fileId);
  stream.once("error", (error) => {
    if (!res.headersSent) return next(error);
    return res.destroy(error);
  });
  stream.pipe(res);
}

export async function deletePrivateFile(fileId) {
  await getBucket().delete(fileId);
}
