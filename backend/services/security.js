import { createHmac, randomBytes, scrypt as callbackScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(callbackScrypt);
const ACCESS_TOKEN_LIFETIME_SECONDS = 12 * 60 * 60;
const PASSWORD_KEY_LENGTH = 64;

export function assertAuthSecret(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes of secret material");
  }
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, PASSWORD_KEY_LENGTH, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 128 * 1024 * 1024,
  });
  return { salt: salt.toString("base64url"), hash: derived.toString("base64url") };
}

export async function verifyPassword(password, saltValue, hashValue) {
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(hashValue, "base64url");
  if (salt.length !== 16 || expected.length !== PASSWORD_KEY_LENGTH) return false;
  const actual = await scrypt(password, salt, PASSWORD_KEY_LENGTH, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 128 * 1024 * 1024,
  });
  return timingSafeEqual(actual, expected);
}

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createAccessToken(user, secret, now = Date.now()) {
  assertAuthSecret(secret);
  const payload = Buffer.from(JSON.stringify({
    sub: String(user.id),
    email: user.email,
    role: user.accountType,
    exp: Math.floor(now / 1000) + ACCESS_TOKEN_LIFETIME_SECONDS,
  })).toString("base64url");
  const signature = sign(payload, secret);
  return { token: `${payload}.${signature}`, expiresIn: ACCESS_TOKEN_LIFETIME_SECONDS };
}

export function verifyAccessToken(token, secret, now = Date.now()) {
  assertAuthSecret(secret);
  if (typeof token !== "string") return null;
  const [payload, providedSignature, ...extra] = token.split(".");
  if (!payload || !providedSignature || extra.length) return null;

  const expectedSignature = Buffer.from(sign(payload, secret));
  const actualSignature = Buffer.from(providedSignature);
  if (actualSignature.length !== expectedSignature.length || !timingSafeEqual(actualSignature, expectedSignature)) {
    return null;
  }

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      typeof claims.sub !== "string"
      || typeof claims.email !== "string"
      || !["customer", "agent", "admin", "maintenance"].includes(claims.role)
      || !Number.isInteger(claims.exp)
      || claims.exp <= Math.floor(now / 1000)
    ) return null;
    return { id: claims.sub, email: claims.email, role: claims.role };
  } catch {
    return null;
  }
}
