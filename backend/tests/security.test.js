import test from "node:test";
import assert from "node:assert/strict";
import { createAccessToken, hashPassword, verifyAccessToken, verifyPassword } from "../services/security.js";

const secret = "this-is-a-test-secret-with-more-than-32-bytes";

test("password hashes verify only the original password", async () => {
  const stored = await hashPassword("EstateHub-test-password-2026");
  assert.equal(await verifyPassword("EstateHub-test-password-2026", stored.salt, stored.hash), true);
  assert.equal(await verifyPassword("incorrect-password", stored.salt, stored.hash), false);
});

test("signed access tokens enforce signature, role and expiry", () => {
  const now = Date.now();
  const { token } = createAccessToken(
    { id: "user-123", email: "agent@example.com", accountType: "agent" },
    secret,
    now,
  );
  assert.deepEqual(verifyAccessToken(token, secret, now), {
    id: "user-123",
    email: "agent@example.com",
    role: "agent",
  });
  assert.equal(verifyAccessToken(token, "a-different-secret-with-more-than-32-bytes", now), null);
  assert.equal(verifyAccessToken(token, secret, now + 13 * 60 * 60 * 1000), null);
  assert.throws(() => createAccessToken({ id: "user" }, "short"));
});
