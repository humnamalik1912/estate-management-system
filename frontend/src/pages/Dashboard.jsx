import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ArrowRightLeft,
  Gavel,
  HeartHandshake,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Scale,
  Settings,
  ShieldCheck,
  Truck,
  UserRound,
  X
} from "lucide-react";
import { Link, Navigate, NavLink, useLocation, useNavigate } from "react-router-dom";
import PropertyCard from "../components/PropertyCard.jsx";
import DashboardCharts from "../dashboard/DashboardCharts.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";
import ManagementCenter from "./ManagementCenter.jsx";

const customerNavigation = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Browse properties", to: "/properties", icon: Building2 },
  { label: "Property exchange", to: "/exchange", icon: ArrowRightLeft },
  { label: "Co-Living", to: "/coliving", icon: HeartHandshake },
  { label: "Auctions", to: "/auctions", icon: Gavel },
  { label: "Moving Planner", to: "/moving-planner", icon: Truck },
  { label: "My favorites", to: "/dashboard/favorites", icon: Heart },
  { label: "Compare properties", to: "/dashboard/compare", icon: Scale },
  { label: "Recently viewed", to: "/dashboard/recent", icon: Clock3 },
  { label: "My visits", to: "/dashboard/visits", icon: CalendarDays },
  { label: "My profile", to: "/dashboard/profile", icon: UserRound }
];

const agentNavigation = [
  ...customerNavigation,
  { label: "My listings", to: "/dashboard/listings", icon: Building2 }
];

const adminNavigation = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Estate listings", to: "/dashboard/listings", icon: Building2 },
  { label: "Property exchange", to: "/exchange", icon: ArrowRightLeft },
  { label: "Auctions", to: "/auctions", icon: Gavel }
];

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "EH";
}

function dateLabel(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "Date not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en", options).format(date);
}

function EmptyPanel({ icon: Icon, title, copy, action, to = "/properties" }) {
  return (
    <div className="dashboard-empty">
      <span><Icon size={22} /></span><h3>{title}</h3><p>{copy}</p>
      {action && <Link className="button button-primary" to={to}>{action}</Link>}
    </div>
  );
}

function PropertyGrid({ items, favorites, compareIds, toggleFavorite, toggleCompare, emptyTitle, emptyCopy }) {
  const [message, setMessage] = useState("");

  function handleCompare(id) {
    const result = toggleCompare(id);
    setMessage(result.message);
    window.setTimeout(() => setMessage(""), 3000);
  }

  if (!items.length) return <EmptyPanel icon={Building2} title={emptyTitle} copy={emptyCopy} action="Browse properties" />;
  return (
    <>
      {message && <p className="inline-notice" role="status">{message}</p>}
      <div className="property-grid dashboard-property-grid">
        {items.map((property) => (
          <PropertyCard
            key={property.id}
            property={property}
            favorite={favorites.includes(property.id)}
            onToggleFavorite={toggleFavorite}
            compared={compareIds.includes(property.id)}
            onToggleCompare={handleCompare}
          />
        ))}
      </div>
    </>
  );
}

function MetricCard({ label, value, note, icon: Icon, tone, to }) {
  const content = (
    <>
      <span className={`metric-icon ${tone}`}><Icon size={19} /></span>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </>
  );
  return to
    ? <Link className="dashboard-metric dashboard-metric-link" to={to}>{content}<ArrowUpRight className="metric-link-icon" size={15} /></Link>
    : <article className="dashboard-metric">{content}</article>;
}

function ListingForm({ listing, onSubmit, onCancel, error, submitting }) {
  const [form, setForm] = useState(() => listing ? {
    title: listing.title,
    location: listing.location,
    amount: String(listing.amount),
    beds: String(listing.beds),
    baths: String(listing.baths),
    area: String(listing.area),
    type: listing.type,
    image: listing.image,
    description: listing.description,
    amenities: (listing.amenities || []).join(", "),
    yearBuilt: listing.yearBuilt === "Not specified" ? "" : listing.yearBuilt,
    furnishing: listing.furnishing || "Unfurnished"
  } : {
    title: "",
    location: "",
    amount: "",
    beds: "3",
    baths: "2",
    area: "",
    type: "House",
    image: "",
    description: "",
    amenities: "",
    yearBuilt: "",
    furnishing: "Unfurnished"
  });

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  return (
    <section className="dashboard-panel listing-form-panel">
      <div className="dashboard-panel-heading"><div><h2>{listing ? "Edit your listing" : "Create a property listing"}</h2><p>Saved to this browser for your local demo account only.</p></div></div>
      <form className="listing-editor-form" onSubmit={(event) => { event.preventDefault(); onSubmit(form); }}>
        <div className="listing-form-grid">
          <label>Property title<input name="title" value={form.title} onChange={update} required minLength={4} maxLength={100} placeholder="e.g. Modern family home" /></label>
          <label>Location<input name="location" value={form.location} onChange={update} required maxLength={120} placeholder="Neighbourhood, city" /></label>
          <label>Asking price (PKR)<input name="amount" type="number" min="1" step="1" value={form.amount} onChange={update} required placeholder="e.g. 25000000" /></label>
          <label>Property type<select name="type" value={form.type} onChange={update}><option>House</option><option>Villa</option><option>Apartment</option><option>Commercial</option></select></label>
          <label>Bedrooms<input name="beds" type="number" min="0" max="30" value={form.beds} onChange={update} required /></label>
          <label>Bathrooms<input name="baths" type="number" min="0" max="30" value={form.baths} onChange={update} required /></label>
          <label>Area (sqft)<input name="area" type="number" min="1" value={form.area} onChange={update} required /></label>
          <label>Year built<input name="yearBuilt" inputMode="numeric" maxLength="4" value={form.yearBuilt} onChange={update} placeholder="e.g. 2022" /></label>
          <label>Furnishing<select name="furnishing" value={form.furnishing} onChange={update}><option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option></select></label>
          <label className="listing-form-wide">Image URL (optional)<input name="image" type="text" inputMode="url" value={form.image} onChange={update} placeholder="https://... (a local placeholder is used if blank)" /></label>
          <label className="listing-form-wide">Amenities, separated by commas<input name="amenities" value={form.amenities} onChange={update} placeholder="Parking, garden, modern kitchen" /></label>
          <label className="listing-form-wide">Description<textarea name="description" value={form.description} onChange={update} required minLength={10} maxLength={1200} rows="5" placeholder="Describe the property and its features." /></label>
        </div>
        <p className="form-disclaimer">Demo listing only. No listing is published to a marketplace or backend. New listings are unverified.</p>
        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        <div className="listing-form-actions"><button className="button button-outline" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving..." : listing ? "Save changes" : "Add listing"}</button></div>
      </form>
    </section>
  );
}

export default function Dashboard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const estate = useEstate();
  const accountType = (user.accountType || "Customer").trim().toLowerCase();
  const isAdmin = user.role === "admin" || accountType === "admin" || accountType === "estate admin";
  const isAgent = user.role === "agent" || accountType === "agent";
  const isMaintenance = user.role === "maintenance" || accountType === "maintenance";
  const managementNavigation = { label: "Property operations", to: "/dashboard/management", icon: ClipboardList };
  const navigation = isAdmin
    ? [...adminNavigation, managementNavigation]
    : isMaintenance
      ? [{ label: "Overview", to: "/dashboard", icon: LayoutDashboard, end: true }, managementNavigation]
      : [...(isAgent ? agentNavigation : customerNavigation), managementNavigation];
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || "" });
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [actionError, setActionError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const listingEditMatch = pathname.match(/^\/dashboard\/listings\/([^/]+)\/edit$/);
  const editingListing = listingEditMatch
    ? estate.userListings.find((item) => String(item.id) === decodeURIComponent(listingEditMatch[1]))
    : null;
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const pageTitle = useMemo(() => {
    if (pathname === "/dashboard") return "Overview";
    if (pathname === "/dashboard/favorites") return "My favorites";
    if (pathname === "/dashboard/compare") return "Compare properties";
    if (pathname === "/dashboard/recent") return "Recently viewed";
    if (pathname === "/dashboard/visits") return "My visits";
    if (pathname === "/dashboard/profile") return "My profile";
    if (pathname === "/dashboard/notifications") return "Notifications";
    if (pathname === "/dashboard/management") return "Property operations";
    if (pathname.includes("/dashboard/listings")) {
      if (isAdmin) return "Estate listings";
      return listingEditMatch ? "Edit listing" : pathname.endsWith("/new") ? "Add a listing" : "My listings";
    }
    return "Overview";
  }, [pathname, listingEditMatch, isAdmin]);

  const activeVisits = estate.visits.filter((visit) => visit.status === "Requested" || visit.status === "Confirmed");

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    try {
      await updateProfile(profile);
      setProfileMessage("Your profile was updated.");
    } catch (error) {
      setProfileError(error.message);
    }
  }

  function saveListing(form) {
    setFormError("");
    setSaving(true);
    try {
      if (listingEditMatch) {
        estate.updateListing(decodeURIComponent(listingEditMatch[1]), form);
      } else {
        estate.createListing(form);
      }
      navigate("/dashboard/listings");
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  function removeListing(listing) {
    if (!window.confirm(`Delete "${listing.title}" from your local demo listings?`)) return;
    setActionError("");
    try {
      estate.deleteListing(listing.id);
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function cancelVisit(visitId) {
    setActionError("");
    try {
      await estate.cancelVisit(visitId);
    } catch (error) {
      setActionError(error.message);
    }
  }

  function handleCompare(id) {
    const result = estate.toggleCompare(id);
    setActionError(result.message);
  }

  function renderAdminOverview() {
    const availableCount = estate.properties.filter((item) => (item.status || "Available") === "Available").length;
    const verifiedCount = estate.properties.filter((item) => item.verified).length;
    const demoListingCount = estate.properties.filter((item) => item.ownerEmail).length;
    const recentListings = estate.properties
      .slice()
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .slice(0, 5);

    return (
      <>
        <div className="dashboard-metrics">
          <MetricCard label="Estate properties" value={String(estate.properties.length).padStart(2, "0")} note="In this browser's portfolio" icon={Building2} tone="blue" to="/dashboard/listings" />
          <MetricCard label="Available listings" value={String(availableCount).padStart(2, "0")} note="Currently marked available" icon={Check} tone="green" to="/dashboard/listings" />
          <MetricCard label="Verified properties" value={String(verifiedCount).padStart(2, "0")} note="Based on listing records" icon={ShieldCheck} tone="yellow" to="/dashboard/listings" />
          <MetricCard label="Demo-submitted listings" value={String(demoListingCount).padStart(2, "0")} note="Created in this browser" icon={Plus} tone="orange" to="/dashboard/listings" />
        </div>
        <div className="dashboard-quick-actions">
          <Link to="/dashboard/listings"><Building2 size={17} /> View estate listings <ArrowUpRight size={15} /></Link>
          <Link to="/properties"><ArrowUpRight size={17} /> Open public catalogue <ArrowUpRight size={15} /></Link>
          <Link to="/dashboard/profile"><UserRound size={17} /> Edit your profile <ArrowUpRight size={15} /></Link>
        </div>
        <DashboardCharts
          properties={estate.properties}
          favoriteProperties={estate.favoriteProperties}
          compareProperties={estate.compareProperties}
          recentlyViewed={estate.recentlyViewedProperties}
          visits={estate.visits}
          isAdmin
        />
        <section className="dashboard-panel admin-inventory-panel">
          <div className="dashboard-panel-heading">
            <div><h2>Recent estate listings</h2><p>Latest properties from the browser's local portfolio.</p></div>
            <Link to="/dashboard/listings" className="dashboard-view-all">View all <ArrowUpRight size={15} /></Link>
          </div>
          {renderAdminInventoryTable(recentListings)}
        </section>
      </>
    );
  }

  function renderAdminInventoryTable(listings) {
    return (
      <div className="admin-table-wrap">
        <table className="admin-listing-table">
          <caption className="visually-hidden">Estate property inventory</caption>
          <thead><tr><th scope="col">Property</th><th scope="col">Owner</th><th scope="col">Price</th><th scope="col">Status</th><th scope="col">Verification</th></tr></thead>
          <tbody>{listings.map((listing) => (
            <tr key={listing.id}>
              <td><Link to={`/property/${listing.id}`}>{listing.title}</Link><small>{listing.location}</small></td>
              <td>{listing.ownerName || "EstateHub sample"}</td>
              <td>{listing.price}</td>
              <td><span className={`booking-status ${listing.status === "Available" ? "green" : "muted"}`}>{listing.status || "Available"}</span></td>
              <td>{listing.verified ? <span className="admin-verified"><ShieldCheck size={14} /> Verified</span> : <span className="admin-unverified">Unverified</span>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    );
  }

  function renderOverview() {
    if (isAdmin) return renderAdminOverview();
    const recommendations = estate.properties.filter((item) => !estate.favorites.includes(item.id)).slice(0, 3);
    return (
      <>
        <div className="dashboard-metrics">
          <MetricCard label="Available properties" value={String(estate.properties.filter((item) => (item.status || "Available") === "Available").length).padStart(2, "0")} note="In the current collection" icon={Building2} tone="blue" to="/properties" />
          <MetricCard label="Saved properties" value={String(estate.favorites.length).padStart(2, "0")} note="Your personal shortlist" icon={Heart} tone="green" to="/dashboard/favorites" />
          <MetricCard label="Recently viewed" value={String(estate.recentlyViewedProperties.length).padStart(2, "0")} note="Saved in this browser" icon={Clock3} tone="orange" to="/dashboard/recent" />
          <MetricCard label="Upcoming visits" value={String(activeVisits.length).padStart(2, "0")} note="Your visit requests" icon={CalendarDays} tone="yellow" to="/dashboard/visits" />
        </div>
        <div className="dashboard-quick-actions">
          <Link to="/properties"><Building2 size={17} /> Browse properties <ArrowUpRight size={15} /></Link>
          {isAgent && <Link to="/dashboard/listings/new"><Plus size={17} /> Add a listing <ArrowUpRight size={15} /></Link>}
          <Link to="/dashboard/profile"><UserRound size={17} /> Edit your profile <ArrowUpRight size={15} /></Link>
        </div>
        <DashboardCharts
          properties={estate.properties}
          favoriteProperties={estate.favoriteProperties}
          compareProperties={estate.compareProperties}
          recentlyViewed={estate.recentlyViewedProperties}
          visits={estate.visits}
          isAdmin={false}
        />

        <div className="dashboard-overview-columns">
          <section className="dashboard-panel">
            <div className="dashboard-panel-heading"><div><h2>Places picked for you</h2><p>Ideas from the current property collection</p></div><Link to="/properties" className="dashboard-view-all">Browse all <ArrowUpRight size={15} /></Link></div>
            <PropertyGrid items={recommendations} favorites={estate.favorites} compareIds={estate.compareIds} toggleFavorite={estate.toggleFavorite} toggleCompare={estate.toggleCompare} emptyTitle="You’ve explored every property" emptyCopy="Check back when new demo listings are added." />
          </section>
          <div className="dashboard-side-panels">
            <section className="dashboard-panel dashboard-activity-panel">
              <div className="dashboard-panel-heading"><div><h2>Recent activity</h2><p>Actions on your demo account</p></div></div>
              {estate.activities.length ? <div className="activity-list">{estate.activities.slice(0, 5).map((activity) => <article className="activity-item" key={activity.id}><span className="activity-icon blue"><Check size={16} /></span><span><strong>{activity.message}</strong><small>{dateLabel(activity.createdAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></span></article>)}</div> : <p className="dashboard-muted">Your saved searches and actions will appear here.</p>}
            </section>
            <section className="dashboard-panel">
              <div className="dashboard-panel-heading"><div><h2>Next visit</h2><p>Your upcoming saved requests</p></div><Link to="/dashboard/visits" className="dashboard-view-all">View all <ArrowUpRight size={15} /></Link></div>
              {activeVisits[0] ? <div className="next-visit-card"><span className="visit-date-icon"><CalendarDays size={18} /></span><div><strong>{activeVisits[0].propertyTitle}</strong><small>{dateLabel(activeVisits[0].date)} · {activeVisits[0].time}</small><span className="booking-status yellow">{activeVisits[0].status}</span></div></div> : <p className="dashboard-muted">No visits requested yet. Open a property and choose “Schedule a visit”.</p>}
            </section>
          </div>
        </div>
      </>
    );
  }

  function renderVisits() {
    return estate.visits.length ? (
      <div className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Your visit requests</h2><p>Requests are stored in this browser only. They are not sent to an agent.</p></div></div>
        <div className="visit-list">{estate.visits.map((visit) => (
          <article className="visit-row" key={visit.id}>
            <span className="visit-date-icon"><CalendarDays size={19} /></span>
            <div className="visit-row-info"><strong>{visit.propertyTitle}</strong><span>{visit.location}</span><small>{dateLabel(visit.date)} · {visit.time}</small></div>
            <span className={`booking-status ${visit.status === "Requested" ? "yellow" : visit.status === "Confirmed" ? "green" : "muted"}`}>{visit.status}</span>
            {visit.status !== "Cancelled" && <button className="text-button danger-text" type="button" onClick={() => cancelVisit(visit.id)}>Cancel request</button>}
          </article>
        ))}</div>
      </div>
    ) : <EmptyPanel icon={CalendarDays} title="No visits scheduled yet" copy="Save a viewing request from a property details page. It will appear here in your local demo dashboard." action="Explore properties" />;
  }

  function renderProfile() {
    return (
      <section className="dashboard-panel profile-panel">
        <div className="dashboard-panel-heading"><div><h2>Personal information</h2><p>Update your details for this local demo account.</p></div></div>
        <form className="profile-editor-form" onSubmit={saveProfile}>
          <label>Full name<input value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))} required minLength={2} maxLength={100} /></label>
          <label>Email address<input type="email" value={user.email} disabled /><small>Email cannot be changed in the local demo.</small></label>
          <label>Phone number<input type="tel" value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} required minLength={7} maxLength={24} /></label>
          <label>Account type<input value={user.accountType} disabled /></label>
          {profileError && <p className="form-message form-message-error" role="alert">{profileError}</p>}
          {profileMessage && <p className="form-message form-message-success" role="status">{profileMessage}</p>}
          <button type="submit" className="button button-primary">Save profile</button>
        </form>
        <p className="form-disclaimer">Profile details are stored in browser storage and are not synced to a server.</p>
      </section>
    );
  }

  function renderListings() {
    if (isAdmin) {
      return (
        <section className="dashboard-panel admin-inventory-panel">
          <div className="dashboard-panel-heading">
            <div><h2>Estate property inventory</h2><p>All sample and browser-created listings visible to this local demo account.</p></div>
            <Link to="/properties" className="dashboard-view-all">Public catalogue <ArrowUpRight size={15} /></Link>
          </div>
          {estate.properties.length
            ? renderAdminInventoryTable(estate.properties)
            : <EmptyPanel icon={Building2} title="No properties in the portfolio" copy="Estate listings will appear here when the sample or demo collection is available." />}
          <p className="form-disclaimer">This is a read-only local preview. Listing changes and role permissions are not managed by a backend.</p>
        </section>
      );
    }
    if (pathname.endsWith("/new") || listingEditMatch) {
      if (listingEditMatch && !editingListing) return <EmptyPanel icon={ShieldCheck} title="Listing not found" copy="You can only edit a listing created by your own demo account." action="Back to my listings" to="/dashboard/listings" />;
      return <ListingForm key={pathname} listing={editingListing} onSubmit={saveListing} onCancel={() => navigate("/dashboard/listings")} error={formError} submitting={saving} />;
    }
    return (
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Your property listings</h2><p>Create and manage listings stored in this browser.</p></div><Link className="button button-primary" to="/dashboard/listings/new"><Plus size={16} /> Add listing</Link></div>
        {estate.userListings.length ? <div className="managed-listings">{estate.userListings.map((listing) => (
          <article className="managed-listing" key={listing.id}>
            <img src={listing.image || "/property-placeholder.svg"} alt="" onError={(event) => { event.currentTarget.src = "/property-placeholder.svg"; }} />
            <div className="managed-listing-info"><strong>{listing.title}</strong><span>{listing.location}</span><small>{listing.price} · {listing.beds} beds · {listing.area} sqft</small></div>
            <div className="managed-listing-state"><span className={`booking-status ${listing.status === "Available" ? "green" : "muted"}`}>{listing.status}</span><small>Unverified demo listing</small></div>
            <div className="managed-listing-actions"><Link className="button button-outline" to={`/dashboard/listings/${encodeURIComponent(listing.id)}/edit`}>Edit</Link><button className="button button-danger" type="button" onClick={() => removeListing(listing)}>Delete</button></div>
          </article>
        ))}</div> : <EmptyPanel icon={Building2} title="No listings yet" copy="Create a demo property listing to manage it from your dashboard. New listings are not published or verified." action="Create a listing" to="/dashboard/listings/new" />}
      </section>
    );
  }

  function renderCompare() {
    return estate.compareProperties.length ? (
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Compare your shortlist</h2><p>Compare up to four properties side by side.</p></div><Link to="/properties" className="dashboard-view-all">Add properties <ArrowUpRight size={15} /></Link></div>
        <div className="compare-table-wrap"><table className="property-compare-table"><caption className="visually-hidden">Side-by-side property comparison</caption><thead><tr><th scope="col">Property detail</th>{estate.compareProperties.map((property) => <th scope="col" key={property.id}><Link to={`/property/${property.id}`}>{property.title}</Link><button className="compare-remove" type="button" onClick={() => handleCompare(property.id)} aria-label={`Remove ${property.title} from compare`}><X size={15} /></button></th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Asking price</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.price}</td>)}</tr>
            <tr><th scope="row">Location</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.location}</td>)}</tr>
            <tr><th scope="row">Property type</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.type}</td>)}</tr>
            <tr><th scope="row">Bedrooms</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.beds || "—"}</td>)}</tr>
            <tr><th scope="row">Bathrooms</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.baths}</td>)}</tr>
            <tr><th scope="row">Area</th>{estate.compareProperties.map((property) => <td key={property.id}>{Number(property.area).toLocaleString()} sqft</td>)}</tr>
            <tr><th scope="row">Availability</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.status || "Available"}</td>)}</tr>
            <tr><th scope="row">Verification</th>{estate.compareProperties.map((property) => <td key={property.id}>{property.verified ? "Verified" : "Not verified"}</td>)}</tr>
          </tbody>
        </table></div>
      </section>
    ) : <EmptyPanel icon={Scale} title="Your comparison is empty" copy="Use the compare control on property cards to build a shortlist of up to four homes." action="Browse properties" />;
  }

  function renderNotifications() {
    return estate.notifications.length ? (
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><h2>Your notifications</h2><p>Updates about actions in your local demo account.</p></div><button className="text-button" type="button" onClick={estate.markNotificationsRead}>Mark all as read</button></div>
        <div className="notification-list">{estate.notifications.map((item) => <article className={`notification-row ${item.read ? "" : "notification-unread"}`} key={item.id}><span className="notification-check"><Check size={16} /></span><div><strong>{item.message}</strong><small>{dateLabel(item.createdAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></div>{!item.read && <span className="notification-dot" aria-label="Unread" />}</article>)}</div>
      </section>
    ) : <EmptyPanel icon={Bell} title="You’re all caught up" copy="Your account activity and updates will appear here." />;
  }

  function renderContent() {
    if (pathname === "/dashboard/management") return <ManagementCenter />;
    if (isAdmin && ["/dashboard/favorites", "/dashboard/compare", "/dashboard/recent", "/dashboard/visits"].includes(pathname)) {
      return <Navigate to="/dashboard" replace />;
    }
    if (!isAgent && !isAdmin && pathname.startsWith("/dashboard/listings")) {
      return <Navigate to="/dashboard" replace />;
    }
    if (pathname === "/dashboard/favorites") return <PropertyGrid items={estate.favoriteProperties} favorites={estate.favorites} compareIds={estate.compareIds} toggleFavorite={estate.toggleFavorite} toggleCompare={estate.toggleCompare} emptyTitle="No saved homes yet" emptyCopy="Tap the heart on a property card to add a home to your favorites." />;
    if (pathname === "/dashboard/compare") return renderCompare();
    if (pathname === "/dashboard/recent") return <PropertyGrid items={estate.recentlyViewedProperties} favorites={estate.favorites} compareIds={estate.compareIds} toggleFavorite={estate.toggleFavorite} toggleCompare={estate.toggleCompare} emptyTitle="Nothing viewed just yet" emptyCopy="Open a property details page and it will appear in your recent list." />;
    if (pathname === "/dashboard/visits") return renderVisits();
    if (pathname === "/dashboard/profile") return renderProfile();
    if (pathname.startsWith("/dashboard/listings")) return renderListings();
    if (pathname === "/dashboard/notifications") return renderNotifications();
    return renderOverview();
  }

  return (
    <main className="dashboard-shell">
      {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="Close dashboard navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <Link to="/" className="dashboard-brand"><span className="brand-mark">E</span><span>EstateHub<small>PROPERTY WORKSPACE</small></span></Link>
        <div className="dashboard-nav-label">{isAdmin ? "ESTATE ADMIN" : isAgent ? "AGENT WORKSPACE" : "CUSTOMER WORKSPACE"}</div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          {navigation.map(({ label, to, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => isActive ? "current" : ""}><Icon /> {label}{label === "My favorites" && estate.favorites.length > 0 && <span className="nav-count">{estate.favorites.length}</span>}{label === "Compare properties" && estate.compareIds.length > 0 && <span className="nav-count">{estate.compareIds.length}</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="dashboard-nav-label">ACCOUNT</div>
          <NavLink to="/dashboard/notifications" onClick={() => setSidebarOpen(false)}><Bell /> Notifications {estate.unreadNotifications > 0 && <span className="nav-count">{estate.unreadNotifications}</span>}</NavLink>
          <NavLink to="/dashboard/profile" onClick={() => setSidebarOpen(false)}><Settings /> Settings & profile</NavLink>
          <div className="sidebar-preview-card"><span className="preview-spark">✦</span><strong>{isAdmin ? "Estate admin workspace" : "EstateHub workspace"}</strong><p>{isAdmin ? "Administrator access is assigned by the backend." : "Account access is backend-managed; property activity is still stored in this browser."}</p><Link to="/about">About EstateHub <ArrowUpRight size={14} /></Link></div>
          <button type="button" className="dashboard-logout" onClick={handleLogout}><LogOut /> Sign out</button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button type="button" className="dashboard-menu-toggle" aria-label="Open dashboard navigation" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu /></button>
          <div className="dashboard-breadcrumb">Workspace <span>/</span> <strong>{pageTitle}</strong></div>
          <div className="dashboard-top-actions"><span className="demo-pill">LOCAL DEMO</span>
            <div className="notification-menu-wrap">
              <button type="button" className="dashboard-icon-button notification-trigger" aria-label={`Notifications, ${estate.unreadNotifications} unread`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}><Bell />{estate.unreadNotifications > 0 && <i />}</button>
              {notificationsOpen && <div className="notification-popover"><div className="notification-popover-heading"><strong>Notifications</strong><button className="text-button" type="button" onClick={() => { estate.markNotificationsRead(); setNotificationsOpen(false); }}>Mark read</button></div>
                {estate.notifications.slice(0, 4).map((item) => <div className={`notification-popover-item ${item.read ? "" : "notification-unread"}`} key={item.id}><span>{item.message}</span><small>{dateLabel(item.createdAt, { month: "short", day: "numeric" })}</small></div>)}
                {!estate.notifications.length && <p className="dashboard-muted">You’re all caught up.</p>}
                <Link to="/dashboard/notifications" onClick={() => setNotificationsOpen(false)}>View all notifications <ArrowUpRight size={14} /></Link>
              </div>}
            </div>
            <button type="button" className="dashboard-icon-button dashboard-signout-button" aria-label="Sign out" title="Sign out" onClick={handleLogout}><LogOut /></button>
            <Link to="/dashboard/profile" className="dashboard-profile"><span className="profile-avatar">{initials(user.name)}</span><span><strong>{user.name}</strong><small>{user.accountType} account</small></span><ChevronDown size={15} /></Link>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-welcome"><div><span className="eyebrow">{today}</span><h1>{pathname === "/dashboard" ? <>Welcome, <span>{user.name.split(" ")[0]}.</span></> : pageTitle}</h1>
            <p>{pathname === "/dashboard" ? isAdmin ? "A clear view of the EstateHub property portfolio." : isAgent ? "Manage your property journey and listings in one place." : "Your saved homes, visits, and property journey in one place." : "Manage your EstateHub demo account and property activity."}</p></div>
            {pathname === "/dashboard" && (isAdmin
              ? <Link to="/dashboard/listings" className="button button-primary"><Building2 size={17} /> View portfolio</Link>
              : isAgent
                ? <Link to="/dashboard/listings/new" className="button button-primary"><Plus size={17} /> Create listing</Link>
                : <Link to="/properties" className="button button-primary"><Building2 size={17} /> Explore listings</Link>)}
          </div>
          {actionError && <div className="dashboard-action-alert" role="status"><span>{actionError}</span><button type="button" aria-label="Dismiss message" onClick={() => setActionError("")}><X size={16} /></button></div>}
          <div className="dashboard-demo-notice"><span>i</span><p><strong>{isAdmin ? "Administrator workspace." : "Account workspace."}</strong> Your account is authenticated by the backend; listings, visits, and activity are still stored locally until their server workflows are connected.</p></div>
          {renderContent()}
          <footer className="dashboard-footer"><span>EstateHub · server-backed account</span><Link to="/">Return to website <ArrowUpRight size={14} /></Link></footer>
        </div>
      </div>
    </main>
  );
}
