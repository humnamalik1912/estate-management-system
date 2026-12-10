import multer from "multer";

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

export const verificationUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error("Upload a PDF, JPEG, or PNG ownership document");
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

export const complaintUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter(_req, file, callback) {
    if (!["image/jpeg", "image/png"].includes(file.mimetype)) {
      const error = new Error("Complaint attachments must be JPEG or PNG images");
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

export function hasValidFileSignature(file) {
  if (!file?.buffer) return false;
  if (file.mimetype === "application/pdf") {
    return file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (file.mimetype === "image/png") {
    return file.buffer.length >= 8
      && file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (file.mimetype === "image/jpeg") {
    return file.buffer.length >= 3
      && file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  }
  return false;
}
