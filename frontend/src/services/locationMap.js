const MARKET_CITIES = [
  { city: "Karachi", searchTerms: ["karachi"], position: [24.8607, 67.0011] },
  { city: "Lahore", searchTerms: ["lahore"], position: [31.5204, 74.3587] },
  { city: "Islamabad", searchTerms: ["islamabad"], position: [33.6844, 73.0479] },
  { city: "Rawalpindi", searchTerms: ["rawalpindi"], position: [33.5651, 73.0169] },
  { city: "Peshawar", searchTerms: ["peshawar"], position: [34.0151, 71.5249] },
  { city: "Faisalabad", searchTerms: ["faisalabad"], position: [31.4504, 73.135] },
  { city: "Multan", searchTerms: ["multan"], position: [30.1575, 71.5249] },
  { city: "Quetta", searchTerms: ["quetta"], position: [30.1798, 66.975] },
  { city: "Hyderabad", searchTerms: ["hyderabad"], position: [25.396, 68.3578] },
  { city: "Gujranwala", searchTerms: ["gujranwala"], position: [32.1877, 74.1945] },
  { city: "Sialkot", searchTerms: ["sialkot"], position: [32.4945, 74.5229] },
  { city: "Sargodha", searchTerms: ["sargodha"], position: [32.0836, 72.6711] },
  { city: "Bahawalpur", searchTerms: ["bahawalpur"], position: [29.3956, 71.6836] },
  { city: "Abbottabad", searchTerms: ["abbottabad"], position: [34.1688, 73.2215] },
];

export function findMarketCity(location) {
  const normalized = typeof location === "string" ? location.toLowerCase() : "";
  return MARKET_CITIES.find((market) => market.searchTerms.some((term) => normalized.includes(term))) || null;
}

export function groupPropertiesByMarket(properties) {
  const markets = new Map();
  let unmappedCount = 0;

  for (const property of properties) {
    const city = findMarketCity(property.location);
    if (!city) {
      unmappedCount += 1;
      continue;
    }

    if (!markets.has(city.city)) {
      markets.set(city.city, { ...city, properties: [] });
    }
    markets.get(city.city).properties.push(property);
  }

  return { markets: Array.from(markets.values()), unmappedCount };
}
