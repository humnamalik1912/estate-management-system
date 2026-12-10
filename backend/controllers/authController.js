import User from "../models/User.js";
import { createAccessToken, hashPassword, verifyPassword } from "../services/security.js";

const ROLES = {
  customer: "Customer",
  agent: "Agent",
  admin: "Admin",
  maintenance: "Maintenance",
};

function safeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.accountType,
    accountType: ROLES[user.accountType],
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const requestedRole = body.accountType;
    if (
      name.length < 2 || name.length > 100
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
      || phone.length > 24
      || password.length < 8 || password.length > 128
      || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)
      || !["Customer", "Agent"].includes(requestedRole)
    ) {
      return res.status(400).json({ error: "Enter valid account details and choose a password with 8+ characters, mixed case, and a number" });
    }
    if (await User.exists({ email })) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const { salt, hash } = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      phone,
      accountType: requestedRole === "Agent" ? "agent" : "customer",
      passwordHash: hash,
      passwordSalt: salt,
    });
    return res.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "An account with this email already exists" });
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

    const user = await User.findOne({ email }).select("+passwordHash +passwordSalt");
    if (!user) {
      return res.status(401).json({ error: "Email or password is incorrect" });
    }
    const valid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Email or password is incorrect" });

    const session = createAccessToken(user, process.env.JWT_SECRET);
    const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
    const maxAge = req.body?.remember === true ? `; Max-Age=${session.expiresIn}` : "";
    res.set("Set-Cookie", `estatehub_session=${session.token}; Path=/api; HttpOnly; SameSite=Lax${maxAge}${secure}`);
    return res.json({ expiresIn: session.expiresIn, user: safeUser(user) });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  res.set("Set-Cookie", `estatehub_session=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  return res.status(204).end();
}

export async function currentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: "Account is no longer available" });
    return res.json({ user: safeUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function updateCurrentUser(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (name.length < 2 || name.length > 100 || phone.length < 7 || phone.length > 24) {
      return res.status(400).json({ error: "Enter a valid name and phone number" });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, phone } },
      { new: true, runValidators: true },
    );
    if (!user) return res.status(404).json({ error: "Account not found" });
    return res.json({ user: safeUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function listAccounts(req, res, next) {
  try {
    const role = req.query.role;
    if (!["customer", "agent", "maintenance"].includes(role)) {
      return res.status(400).json({ error: "Choose customer, agent, or maintenance as the account role" });
    }
    const users = await User.find({ accountType: role })
      .select("name email phone accountType")
      .sort({ name: 1 })
      .limit(200);
    return res.json(users.map(safeUser));
  } catch (error) {
    return next(error);
  }
}
