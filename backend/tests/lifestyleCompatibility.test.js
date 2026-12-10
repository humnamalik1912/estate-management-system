import test from "node:test";
import assert from "node:assert/strict";
import { scoreLifestyleCompatibility } from "../services/lifestyleCompatibility.js";

test("lifestyle compatibility returns a weighted percentage and treats flexible routines as compatible", () => {
  const expected = { smoking: "no", pets: "no", routine: "early", cleanliness: "tidy", social: "quiet" };
  assert.equal(scoreLifestyleCompatibility(expected, expected), 100);
  assert.equal(scoreLifestyleCompatibility(expected, {
    smoking: "yes",
    pets: "yes",
    routine: "flexible",
    cleanliness: "balanced",
    social: "balanced",
  }), 55);
});

test("unspecified host lifestyle preferences do not reduce compatibility", () => {
  assert.equal(scoreLifestyleCompatibility({}, {
    smoking: "sometimes",
    pets: "yes",
    routine: "late",
    cleanliness: "relaxed",
    social: "social",
  }), 100);
});
