import { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import { Link } from "react-router-dom";
import { formatPkr } from "../services/propertyTools.js";
import { groupPropertiesByMarket } from "../services/locationMap.js";
import "leaflet/dist/leaflet.css";

const PAKISTAN_CENTER = [30.3753, 69.3451];

function FitMarkets({ markets }) {
  const map = useMap();

  useEffect(() => {
    if (!markets.length) {
      map.setView(PAKISTAN_CENTER, 5);
      return;
    }
    const bounds = L.latLngBounds(markets.map((market) => market.position));
    map.fitBounds(bounds.pad(markets.length === 1 ? 0.35 : 0.15), { maxZoom: markets.length === 1 ? 10 : 7 });
  }, [map, markets]);

  return null;
}

function propertyPrice(property) {
  const transaction = property.listingType || property.transactionType || "Buy";
  const amount = transaction === "Rent" ? Number(property.monthlyRent || property.amount) : Number(property.amount);
  return formatPkr(amount);
}

export default function PropertyMap({ properties, id = "property-map" }) {
  const { markets, unmappedCount } = useMemo(() => groupPropertiesByMarket(properties), [properties]);

  return (
    <section id={id} className="content-width property-map-panel" aria-label="Property locations map">
      <div className="property-map-copy">
        <span className="eyebrow">EXPLORE BY LOCATION</span>
        <h2>Find a place to call home.</h2>
        <blockquote>A home is more than an address. It's where your next chapter begins.</blockquote>
        <p>Explore the areas your shortlisted homes call home. Select a marker to see listings.</p>
        <div className="property-map-count">
          <strong>{markets.length}</strong>
          <span>{markets.length === 1 ? "market area" : "market areas"}</span>
        </div>
        <div className="property-map-footer">
          <span><i aria-hidden="true" /> Listing clusters by city</span>
          <p>Markers show approximate city-centre areas, not exact property addresses.{unmappedCount > 0 ? ` ${unmappedCount} ${unmappedCount === 1 ? "listing has" : "listings have"} no recognized city and remain in the results above.` : ""}</p>
        </div>
      </div>
      <div className="property-map-main">
        <div className="property-map-frame">
          <MapContainer center={PAKISTAN_CENTER} zoom={5} scrollWheelZoom={false} minZoom={4} maxZoom={12}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitMarkets markets={markets} />
            {markets.map((market) => (
              <CircleMarker
                key={market.city}
                center={market.position}
                radius={Math.min(15, 8 + market.properties.length)}
                pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#2b62c9", fillOpacity: 0.92 }}
              >
                <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                  {market.city} · {market.properties.length} {market.properties.length === 1 ? "listing" : "listings"}
                </Tooltip>
                <Popup>
                  <div className="property-map-popup">
                    <strong>{market.city}</strong>
                    {market.properties.map((property) => (
                      <Link key={property.id} to={`/property/${property.id}`}>
                        <span>{property.title}</span>
                        <small>{propertyPrice(property)} · {property.type}</small>
                      </Link>
                    ))}
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>
    </section>
  );
}
