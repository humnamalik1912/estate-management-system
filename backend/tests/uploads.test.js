import test from "node:test";
import assert from "node:assert/strict";
import { hasValidFileSignature } from "../middleware/uploads.js";

test("private uploads must match their declared PDF or image format", () => {
  assert.equal(hasValidFileSignature({
    mimetype: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\n"),
  }), true);
  assert.equal(hasValidFileSignature({
    mimetype: "image/png",
    buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  }), true);
  assert.equal(hasValidFileSignature({
    mimetype: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  }), true);
  assert.equal(hasValidFileSignature({
    mimetype: "image/png",
    buffer: Buffer.from("%PDF-1.7"),
  }), false);
  assert.equal(hasValidFileSignature({ mimetype: "image/jpeg", buffer: Buffer.from([0xff]) }), false);
});
