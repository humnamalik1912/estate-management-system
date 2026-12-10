const PROPERTY_WEIGHTS = {
  location: 0.35,
  budget: 0.3,
  type: 0.2,
  bedrooms: 0.15
};

function transactionType(property) {
  return property.transactionType || (Number(property.monthlyRent) > 0 ? "Rent" : "Buy");
}

function budgetScore(amount, minimum, maximum) {
  if (amount < minimum || (maximum > 0 && amount > maximum)) return 0;
  if (!maximum) return 100;
  const midpoint = minimum + (maximum - minimum) / 2;
  const halfRange = Math.max((maximum - minimum) / 2, 1);
  return Math.round(100 - (Math.abs(amount - midpoint) / halfRange) * 20);
}

export function recommendProperties(properties, preferences) {
  const minimum = Number(preferences.minimumBudget) || 0;
  const maximum = Number(preferences.maximumBudget) || 0;
  const bedrooms = Number(preferences.bedrooms) || 0;
  const locationQuery = preferences.location.trim().toLowerCase();

  return properties
    .filter((property) => {
      const propertyAmount = transactionType(property) === "Rent"
        ? Number(property.monthlyRent)
        : Number(property.amount);
      return transactionType(property) === preferences.transaction
        && propertyAmount >= minimum
        && (!maximum || propertyAmount <= maximum)
        && (preferences.type === "Any" || property.type === preferences.type)
        && Number(property.beds || 0) >= bedrooms;
    })
    .map((property) => {
      const location = String(property.location || "").toLowerCase();
      const locationMatch = !locationQuery || location.includes(locationQuery);
      const score = Math.round(
        (locationMatch ? 100 : 35) * PROPERTY_WEIGHTS.location
        + budgetScore(
          transactionType(property) === "Rent" ? Number(property.monthlyRent) : Number(property.amount),
          minimum,
          maximum
        ) * PROPERTY_WEIGHTS.budget
        + (preferences.type === "Any" || property.type === preferences.type ? 100 : 0) * PROPERTY_WEIGHTS.type
        + (Number(property.beds || 0) >= bedrooms ? 100 : 0) * PROPERTY_WEIGHTS.bedrooms
      );
      const reasons = [];
      if (locationMatch && locationQuery) reasons.push(`Located in your preferred area (${property.location})`);
      else if (!locationQuery) reasons.push(`Located in ${property.location}`);
      if (preferences.type !== "Any") reasons.push(`Matches your ${preferences.type.toLowerCase()} preference`);
      reasons.push(`Fits your ${preferences.transaction.toLowerCase()} budget`);
      if (bedrooms) reasons.push(`${property.beds} bedrooms meets your ${bedrooms}+ bedroom requirement`);
      return { property, score, reasons };
    })
    .sort((left, right) => right.score - left.score || Number(left.property.amount) - Number(right.property.amount));
}

export function calculateInvestment({
  purchasePrice,
  monthlyRent,
  annualMaintenance,
  additionalAnnualExpenses
}) {
  const price = Number(purchasePrice) || 0;
  const annualRentalIncome = (Number(monthlyRent) || 0) * 12;
  const annualExpenses = (Number(annualMaintenance) || 0) + (Number(additionalAnnualExpenses) || 0);
  const netAnnualIncome = annualRentalIncome - annualExpenses;

  return {
    annualRentalIncome,
    rentalYield: price > 0 ? (annualRentalIncome / price) * 100 : 0,
    annualExpenses,
    netAnnualIncome,
    roi: price > 0 ? (netAnnualIncome / price) * 100 : 0,
    paybackYears: netAnnualIncome > 0 && price > 0 ? price / netAnnualIncome : null
  };
}

export function formatPkr(amount) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    currencyDisplay: "code",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}
