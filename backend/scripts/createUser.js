import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import { hashPassword } from "../services/security.js";

async function createPrivilegedUser() {
  const { MONGO_URI, ACCOUNT_TYPE, ACCOUNT_NAME, ACCOUNT_EMAIL, ACCOUNT_PASSWORD } = process.env;
  if (!MONGO_URI) throw new Error("MONGO_URI must be set");
  if (!["admin", "maintenance"].includes(ACCOUNT_TYPE)) {
    throw new Error("ACCOUNT_TYPE must be admin or maintenance");
  }
  const name = ACCOUNT_NAME?.trim() || "";
  const email = ACCOUNT_EMAIL?.trim().toLowerCase() || "";
  const password = ACCOUNT_PASSWORD || "";
  if (name.length < 2 || name.length > 100) throw new Error("ACCOUNT_NAME must be between 2 and 100 characters");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("ACCOUNT_EMAIL must be a valid email address");
  if (password.length < 12 || password.length > 128 || !/[a-z]/.test(password)
    || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error("ACCOUNT_PASSWORD must be 12–128 characters with mixed case and a number");
  }

  await mongoose.connect(MONGO_URI);
  if (await User.exists({ email })) throw new Error("An account with this email already exists");
  const { salt, hash } = await hashPassword(password);
  await User.create({
    name,
    email,
    accountType: ACCOUNT_TYPE,
    passwordHash: hash,
    passwordSalt: salt,
  });
  console.log(`Created ${ACCOUNT_TYPE} account ${email}`);
}

createPrivilegedUser()
  .catch((error) => {
    console.error("Could not create privileged account:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
