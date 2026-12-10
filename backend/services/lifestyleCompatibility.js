const WEIGHTS = {
  smoking: 25,
  pets: 20,
  routine: 20,
  cleanliness: 20,
  social: 15,
};

const COMPATIBLE_VALUES = {
  routine: { early: ["early", "flexible"], late: ["late", "flexible"], flexible: ["early", "late", "flexible"] },
  cleanliness: { relaxed: ["relaxed", "balanced"], tidy: ["tidy", "balanced"], balanced: ["relaxed", "tidy", "balanced"] },
  social: { quiet: ["quiet", "balanced"], social: ["social", "balanced"], balanced: ["quiet", "social", "balanced"] },
};

export function scoreLifestyleCompatibility(preferences, lifestyle) {
  let score = 0;
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    const expected = preferences?.[key] || "any";
    const actual = lifestyle?.[key] || "any";
    const compatible = expected === "any"
      || actual === "any"
      || expected === actual
      || Boolean(COMPATIBLE_VALUES[key]?.[expected]?.includes(actual));
    if (compatible) score += weight;
  }
  return score;
}
