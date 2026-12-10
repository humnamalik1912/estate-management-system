import test from "node:test";
import assert from "node:assert/strict";
import { auctionStatusAt, minimumPermittedBid } from "../services/auctionRules.js";

test("auction rules calculate the minimum bid from the start price and increment", () => {
  assert.equal(minimumPermittedBid({ currentHighestBid: 0, startingPrice: 10000000, minimumIncrement: 250000 }), 10000000);
  assert.equal(minimumPermittedBid({ currentHighestBid: 10500000, startingPrice: 10000000, minimumIncrement: 250000 }), 10750000);
});

test("auction status reflects start and closing deadlines", () => {
  const now = new Date("2026-12-10T12:00:00.000Z");
  assert.equal(auctionStatusAt({ status: "live", startsAt: "2026-12-10T12:00:00.000Z", closesAt: "2026-12-11T12:00:00.000Z" }, now), "live");
  assert.equal(auctionStatusAt({ status: "scheduled", startsAt: "2026-12-11T12:00:00.000Z", closesAt: "2026-12-12T12:00:00.000Z" }, now), "scheduled");
  assert.equal(auctionStatusAt({ status: "live", startsAt: "2026-12-09T12:00:00.000Z", closesAt: "2026-12-10T11:59:59.000Z" }, now), "closed");
});
