import { verifyAccessToken } from "../services/security.js";

export function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer ([^\s]+)$/i);
  const cookie = (req.get("cookie") || "").split(";").map((part) => part.trim())
    .find((part) => part.startsWith("estatehub_session="));
  const sessionCookie = cookie ? cookie.slice("estatehub_session=".length) : "";
  const user = verifyAccessToken(match?.[1] || sessionCookie, process.env.JWT_SECRET);
  if (!user) {
    return res.status(401).json({ error: "Authentication required or session expired" });
  }
  req.user = user;
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action" });
    }
    return next();
  };
}
