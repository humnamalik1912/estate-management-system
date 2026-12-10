import { Building2, CalendarCheck, ChartNoAxesCombined, Users, Wallet } from "lucide-react";

const metrics = [
  { label: "Sample properties", value: "06", change: "Across 3 cities", icon: Building2, tone: "blue" },
  { label: "Sample inquiries", value: "18", change: "Preview data only", icon: Users, tone: "green" },
  { label: "Visits requested", value: "04", change: "Preview data only", icon: CalendarCheck, tone: "orange" },
  { label: "Sample portfolio", value: "PKR 18.7Cr", change: "Illustrative total", icon: Wallet, tone: "yellow" }
];

const activity = [
  { month: "Jan", value: 38 }, { month: "Feb", value: 54 }, { month: "Mar", value: 44 },
  { month: "Apr", value: 72 }, { month: "May", value: 61 }, { month: "Jun", value: 86 },
  { month: "Jul", value: 68 }, { month: "Aug", value: 94 }, { month: "Sep", value: 76 },
  { month: "Oct", value: 100 }, { month: "Nov", value: 82 }, { month: "Dec", value: 91 }
];

export default function Overview() {
  return (
    <>
      <div className="dashboard-metrics">
        {metrics.map(({ label, value, change, icon: Icon, tone }) => (
          <article className="dashboard-metric" key={label}>
            <div className={`metric-icon ${tone}`}><Icon size={19} /></div><span className="metric-label">{label}</span>
            <strong>{value}</strong><small>{change}</small>
          </article>
        ))}
      </div>
      <div className="dashboard-analytics">
        <section className="dashboard-panel analytics-panel">
          <div className="dashboard-panel-heading"><div><h2>Portfolio activity</h2><p>Illustrative activity · sample dashboard data</p></div><span className="analytics-range"><ChartNoAxesCombined size={15} /> This year</span></div>
          <div className="chart-area" role="img" aria-label="Sample monthly portfolio activity chart">
            <div className="chart-y-labels"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
            <div className="chart-plot"><div className="chart-grid-lines"><i /><i /><i /><i /><i /></div>
              <div className="chart-bars">{activity.map(({ month, value }) => <div className="chart-bar-wrap" key={month}><span className="chart-bar" style={{ height: `${value}%` }} title={`${month}: ${value} sample activity points`} /><small>{month}</small></div>)}</div>
            </div>
          </div>
          <div className="chart-legend"><span /> Sample property activity</div>
        </section>
        <section className="dashboard-panel status-panel">
          <div className="dashboard-panel-heading"><div><h2>Listing mix</h2><p>Sample collection</p></div></div>
          <div className="mix-chart"><div className="mix-ring"><span>06<small>listings</small></span></div></div>
          <div className="mix-legend"><span><i className="legend-blue" /> Houses & villas <strong>03</strong></span><span><i className="legend-green" /> Apartments <strong>02</strong></span><span><i className="legend-orange" /> Commercial <strong>01</strong></span></div>
          <p className="mix-note">Sample categories from the current collection.</p>
        </section>
      </div>
    </>
  );
}
