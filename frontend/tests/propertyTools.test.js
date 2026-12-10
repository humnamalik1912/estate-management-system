import test from "node:test";
import assert from "node:assert/strict";
import { calculateInvestment, formatPkr, recommendProperties } from "../src/services/propertyTools.js";

const properties = [
  { id: "a", title: "Clifton apartment", location: "Clifton, Karachi", type: "Apartment", amount: 20000000, beds: 3 },
  { id: "b", title: "DHA villa", location: "DHA, Lahore", type: "Villa", amount: 45000000, beds: 4 },
  { id: "c", title: "Clifton rental", location: "Clifton, Karachi", type: "Apartment", amount: 0, monthlyRent: 100000, beds: 2, transactionType: "Rent" }
];

test("recommendations filter by transaction, budget, type and bedroom count, then explain location fit", () => {
  const results = recommendProperties(properties, {
    transaction: "Buy",
    minimumBudget: "10000000",
    maximumBudget: "30000000",
    location: "Clifton",
    type: "Apartment",
    bedrooms: "2"
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].property.id, "a");
  assert.equal(results[0].score, 100);
  assert.ok(results[0].reasons.some((reason) => reason.includes("preferred area")));
});

test("recommendations can rank rentals independently of purchase listings", () => {
  const results = recommendProperties(properties, {
    transaction: "Rent",
    minimumBudget: "50000",
    maximumBudget: "150000",
    location: "",
    type: "Any",
    bedrooms: "any"
  });

  assert.deepEqual(results.map((result) => result.property.id), ["c"]);
});

test("investment calculations handle expenses, yield, ROI and non-positive returns", () => {
  const result = calculateInvestment({
    purchasePrice: 20000000,
    monthlyRent: 200000,
    annualMaintenance: 300000,
    additionalAnnualExpenses: 100000
  });

  assert.equal(result.annualRentalIncome, 2400000);
  assert.equal(result.rentalYield, 12);
  assert.equal(result.annualExpenses, 400000);
  assert.equal(result.netAnnualIncome, 2000000);
  assert.equal(result.roi, 10);
  assert.equal(result.paybackYears, 10);
  assert.equal(calculateInvestment({ purchasePrice: 100, monthlyRent: 0, annualMaintenance: 10, additionalAnnualExpenses: 0 }).paybackYears, null);
  assert.match(formatPkr(2160000), /PKR/);
});
