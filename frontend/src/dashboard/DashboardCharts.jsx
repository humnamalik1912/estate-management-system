import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const propertyTypeStyles = {
  House: { tone: "blue", color: "#2563eb" },
  Villa: { tone: "green", color: "#16a36a" },
  Apartment: { tone: "yellow", color: "#e5aa13" },
  Commercial: { tone: "orange", color: "#f47b35" }
};

function countByType(properties) {
  const counts = new Map();
  properties.forEach((property) => {
    const type = property.type || "Other";
    counts.set(type, (counts.get(type) || 0) + 1);
  });

  return [...counts.entries()].map(([label, value]) => ({
    label,
    value,
    ...(propertyTypeStyles[label] || { tone: "orange", color: "#f47b35" })
  }));
}

function DonutChart({ items, total, label }) {
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = items.map((item) => {
    const length = total ? (item.value / total) * circumference : 0;
    const segment = { ...item, length, offset };
    offset += length;
    return segment;
  });

  return (
    <div className="dashboard-donut" role="img" aria-label={`${label}: ${items.map((item) => `${item.label} ${item.value}`).join(", ") || "no properties yet"}`}>
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <circle className="dashboard-donut-track" cx="55" cy="55" r={radius} />
        {segments.map((segment) => (
          <circle
            className="dashboard-donut-segment"
            cx="55"
            cy="55"
            r={radius}
            transform="rotate(-90 55 55)"
            key={segment.label}
            stroke={segment.color}
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
          />
        ))}
      </svg>
      <span className="dashboard-donut-center"><strong>{total}</strong><small>{label}</small></span>
    </div>
  );
}

function TypeMixPanel({ properties, isAdmin }) {
  const items = countByType(properties);
  const total = properties.length;

  return (
    <section className="dashboard-panel dashboard-chart-panel">
      <div className="dashboard-panel-heading">
        <div>
          <h2>{isAdmin ? "Portfolio by property type" : "Your shortlist by type"}</h2>
          <p>{isAdmin ? "A live breakdown of the current demo inventory." : "A quick look at the homes you have saved."}</p>
        </div>
        <span className="chart-heading-icon chart-heading-icon-yellow" aria-hidden="true">✦</span>
      </div>
      <div className="dashboard-donut-layout">
        <DonutChart items={items} total={total} label={isAdmin ? "properties" : "saved homes"} />
        <div className="dashboard-chart-legend">
          {items.map((item) => (
            <Link to={`/properties?type=${encodeURIComponent(item.label)}`} className="dashboard-chart-legend-link" key={item.label}>
              <span className={`dashboard-legend-swatch ${item.tone}`} />
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
          ))}
          {!items.length && (
            <p className="dashboard-chart-empty">
              Save a home to see your shortlist here.
              <Link to="/properties">Explore properties <ArrowUpRight size={12} /></Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function JourneyPanel({ favorites, compareProperties, recentlyViewed, visits }) {
  const items = [
    { label: "Saved homes", value: favorites.length, tone: "blue", to: "/dashboard/favorites" },
    { label: "Compare list", value: compareProperties.length, tone: "green", to: "/dashboard/compare" },
    { label: "Recently viewed", value: recentlyViewed.length, tone: "orange", to: "/dashboard/recent" },
    { label: "Visit requests", value: visits.length, tone: "yellow", to: "/dashboard/visits" }
  ];
  const maxValue = Math.max(1, ...items.map((item) => item.value));
  const hasActivity = items.some((item) => item.value > 0);

  return (
    <section className="dashboard-panel dashboard-chart-panel">
      <div className="dashboard-panel-heading">
        <div><h2>Your home-search activity</h2><p>Your real saved and viewed property counts.</p></div>
        <span className="chart-heading-icon chart-heading-icon-blue" aria-hidden="true">↗</span>
      </div>
      <div className="dashboard-journey-chart">
        {items.map((item) => (
          <Link className="dashboard-journey-row" to={item.to} key={item.label}>
            <span className="dashboard-journey-label">{item.label}</span>
            <span className="dashboard-journey-track">
              <span className={`dashboard-journey-fill ${item.tone}`} style={{ width: item.value ? `${Math.max(8, (item.value / maxValue) * 100)}%` : "0%" }} />
            </span>
            <strong>{item.value}</strong>
          </Link>
        ))}
      </div>
      {!hasActivity && <p className="dashboard-chart-hint">Start with a favorite, comparison, or property visit to build your activity.</p>}
    </section>
  );
}

function StatusPanel({ properties }) {
  const total = properties.length;
  const available = properties.filter((property) => (property.status || "Available") === "Available").length;
  const verified = properties.filter((property) => property.verified).length;
  const rows = [
    {
      label: "Availability",
      parts: [
        { label: "Available", value: available, tone: "green" },
        { label: "Unavailable", value: total - available, tone: "orange" }
      ]
    },
    {
      label: "Verification",
      parts: [
        { label: "Verified", value: verified, tone: "blue" },
        { label: "Unverified", value: total - verified, tone: "yellow" }
      ]
    }
  ];

  return (
    <section className="dashboard-panel dashboard-chart-panel">
      <div className="dashboard-panel-heading">
        <div><h2>Listing health</h2><p>Availability and verification in this portfolio.</p></div>
        <span className="chart-heading-icon chart-heading-icon-green" aria-hidden="true">✓</span>
      </div>
      <div className="dashboard-status-chart">
        {rows.map((row) => (
          <div className="dashboard-status-row" key={row.label}>
            <div className="dashboard-status-heading"><strong>{row.label}</strong><span>{total} listings</span></div>
            <div className="dashboard-status-track" role="img" aria-label={`${row.label}: ${row.parts.map((part) => `${part.label} ${part.value}`).join(", ")}`}>
              {row.parts.map((part) => (
                <span className={`dashboard-status-segment ${part.tone}`} key={part.label} style={{ width: total ? `${(part.value / total) * 100}%` : "0%" }} />
              ))}
            </div>
            <div className="dashboard-status-legend">
              {row.parts.map((part) => <span key={part.label}><i className={`dashboard-legend-swatch ${part.tone}`} />{part.label}<strong>{part.value}</strong></span>)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DashboardCharts({ properties, favoriteProperties, compareProperties, recentlyViewed, visits, isAdmin }) {
  return (
    <div className="dashboard-charts">
      {isAdmin
        ? <TypeMixPanel properties={properties} isAdmin />
        : <>
            <JourneyPanel favorites={favoriteProperties} compareProperties={compareProperties} recentlyViewed={recentlyViewed} visits={visits} />
            <TypeMixPanel properties={favoriteProperties} isAdmin={false} />
          </>}
      {isAdmin
        ? <StatusPanel properties={properties} />
        : <section className="dashboard-panel dashboard-chart-tip">
            <span className="dashboard-tip-spark" aria-hidden="true">✦</span>
            <div><strong>Little steps, closer to home</strong><p>Save a favorite, compare your top choices, or request a visit. Your dashboard keeps them together.</p></div>
            <Link to="/properties" className="dashboard-view-all">Browse homes <ArrowUpRight size={14} /></Link>
          </section>}
    </div>
  );
}
