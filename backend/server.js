import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import auctionRoutes from "./routes/auctionRoutes.js";
import coLivingRoutes from "./routes/coLivingRoutes.js";
import exchangeRoutes from "./routes/exchangeRoutes.js";
import insightsRoutes from "./routes/insightsRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import movingPlanRoutes from "./routes/movingPlanRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import verificationRoutes from "./routes/verificationRoutes.js";
import visitsRoutes from "./routes/visitsRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { assertAuthSecret } from "./services/security.js";
import { settleAuctions } from "./controllers/auctionController.js";

const app = express();
const port = Number(process.env.PORT) || 5000;
const allowedOrigins = new Set(
  (process.env.WEB_ORIGIN || "http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ error: "This origin is not allowed" });
  }
  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Vary", "Origin");
    res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.set("Access-Control-Allow-Credentials", "true");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
});
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/auctions", auctionRoutes);
app.use("/api/exchanges", exchangeRoutes);
app.use("/api/coliving", coLivingRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/verifications", verificationRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/moving-plans", movingPlanRoutes);
app.use("/api/visits", visitsRoutes);
app.use("/api/insights", insightsRoutes);
app.use(errorHandler);

async function start() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI must be set");
  }
  assertAuthSecret(process.env.JWT_SECRET);

  await mongoose.connect(mongoUri);
  const auctionSettlementTimer = setInterval(() => {
    settleAuctions().catch((error) => console.error("Auction settlement failed:", error));
  }, 15000);
  auctionSettlementTimer.unref();
  await settleAuctions();
  app.listen(port, "0.0.0.0", () => {
    console.log(`Backend listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exitCode = 1;
});
