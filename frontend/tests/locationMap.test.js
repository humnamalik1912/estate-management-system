import test from "node:test";
import assert from "node:assert/strict";
import { findMarketCity, groupPropertiesByMarket } from "../src/services/locationMap.js";

test("maps recognized Pakistani cities and groups listings by market", () => {
  const properties = [
    { id: "1", title: "Clifton flat", location: "Clifton, Karachi" },
    { id: "2", title: "DHA home", location: "DHA Phase 6, Karachi" },
    { id: "3", title: "Gulberg house", location: "Gulberg, Lahore" },
  ];

  const { markets, unmappedCount } = groupPropertiesByMarket(properties);

  assert.equal(markets.length, 2);
  assert.equal(markets.find((market) => market.city === "Karachi").properties.length, 2);
  assert.deepEqual(findMarketCity("Blue Area, Islamabad").position, [33.6844, 73.0479]);
  assert.equal(unmappedCount, 0);
});

test("leaves unrecognized areas unmapped instead of guessing coordinates", () => {
  const { markets, unmappedCount } = groupPropertiesByMarket([
    { location: "Unknown neighborhood" },
  ]);

  assert.deepEqual(markets, []);
  assert.equal(unmappedCount, 1);
});
