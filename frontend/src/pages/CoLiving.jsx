import { useCallback, useEffect, useMemo, useState } from "react";
import { BedDouble, Clock3, HeartHandshake, MapPin, PawPrint, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import { apiRequest } from "../services/apiClient.js";

const TYPES = ["Private room", "Shared room", "Studio", "Shared apartment"];
const LIFESTYLE_FIELDS = [
  { key: "smoking", label: "Smoking", values: ["any", "no", "sometimes", "yes"] },
  { key: "pets", label: "Pets", values: ["any", "no", "yes"] },
  { key: "routine", label: "Daily routine", values: ["any", "early", "flexible", "late"] },
  { key: "cleanliness", label: "Cleanliness", values: ["any", "relaxed", "balanced", "tidy"] },
  { key: "social", label: "Social style", values: ["any", "quiet", "balanced", "social"] },
];
const emptyLifestyle = () => Object.fromEntries(LIFESTYLE_FIELDS.map(({ key }) => [key, "any"]));
const currency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const PREVIEW_ROOMS = [
  {
    _id: "preview-room-lahore",
    preview: true,
    title: "Bright private room near Gulberg",
    location: "Gulberg III, Lahore",
    monthlyRent: 45000,
    accommodationType: "Private room",
    availableFrom: "2026-12-20T00:00:00.000Z",
    description: "Furnished room in a shared apartment with a quiet study corner and access to a shared kitchen.",
    amenities: ["Furnished", "Wi-Fi", "Shared kitchen"],
    hostId: { name: "Sample host" },
  },
  {
    _id: "preview-room-islamabad",
    preview: true,
    title: "Shared apartment by the park",
    location: "Bahria Town, Islamabad",
    monthlyRent: 32000,
    accommodationType: "Shared room",
    availableFrom: "2026-12-22T00:00:00.000Z",
    description: "A comfortable shared room in a well-kept apartment close to shops and public transport.",
    amenities: ["Parking", "Laundry", "Balcony"],
    hostId: { name: "Sample host" },
  },
  {
    _id: "preview-room-karachi",
    preview: true,
    title: "Compact studio in DHA",
    location: "DHA Phase 6, Karachi",
    monthlyRent: 58000,
    accommodationType: "Studio",
    availableFrom: "2027-01-01T00:00:00.000Z",
    description: "Private studio with natural light, secure building access, and convenient transport links.",
    amenities: ["Private bath", "Security", "Furnished"],
    hostId: { name: "Sample host" },
  },
];

function recordId(value) {
  return typeof value === "string" ? value : value?._id;
}

function pretty(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
}

function minimumDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function LifestyleFields({ value, onChange }) {
  return (
    <div className="coliving-lifestyle-grid">
      {LIFESTYLE_FIELDS.map(({ key, label, values }) => (
        <label key={key}>{label}<select value={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.value })}>
          {values.map((choice) => <option key={choice} value={choice}>{choice === "any" ? "No preference" : pretty(choice)}</option>)}
        </select></label>
      ))}
    </div>
  );
}

function CoLivingCard({ listing, user, busy, onRequest, previewOnly }) {
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState({ message: "", lifestyle: emptyLifestyle() });

  async function submit(event) {
    event.preventDefault();
    await onRequest(listing._id, form);
    setExpanded(false);
    setForm({ message: "", lifestyle: emptyLifestyle() });
  }

  return (
    <article className="coliving-listing-card">
      <div className="coliving-card-heading">
        <span className="coliving-type"><BedDouble size={15} /> {listing.accommodationType}</span>
        <span className={listing.preview ? "coliving-preview-badge" : "coliving-availability"}>{!listing.preview && <span />} {listing.preview ? "Sample preview" : "Available"}</span>
      </div>
      <h2>{listing.title}</h2>
      <p className="coliving-location"><MapPin size={15} /> {listing.location}</p>
      <div className="coliving-rent">{currency.format(listing.monthlyRent)}<small> / month</small></div>
      {listing.availableFrom && <p className="coliving-date"><Clock3 size={14} /> Available from {dateLabel(listing.availableFrom)}</p>}
      <p className="coliving-description">{listing.description}</p>
      {!!listing.amenities?.length && <div className="coliving-amenities">{listing.amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div>}
      <div className="coliving-host"><span className="coliving-avatar">{(listing.hostId?.name || "H").charAt(0).toUpperCase()}</span><span>Hosted by <strong>{listing.hostId?.name || "EstateHub member"}</strong></span></div>
      {previewOnly ? <p className="coliving-preview-note">Example listing only. Requests open when connected.</p>
        : !user ? <Link className="button button-outline coliving-connect-button" to="/login">Log in to connect</Link>
        : String(recordId(listing.hostId)) === user.id ? <p className="coliving-own-note">This is your room listing.</p>
          : !expanded ? <button className="button button-primary coliving-connect-button" type="button" onClick={() => setExpanded(true)}><HeartHandshake size={16} /> Request to connect</button>
            : (
              <form className="coliving-request-form" onSubmit={submit}>
                <h3>Introduce yourself</h3>
                <p>Your private request and lifestyle match are shared only with this host.</p>
                <label>Short introduction<textarea required minLength="10" maxLength="800" rows="3" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Share a little about yourself and your move-in plans." /></label>
                <strong className="coliving-field-heading">Your lifestyle preferences</strong>
                <LifestyleFields value={form.lifestyle} onChange={(lifestyle) => setForm({ ...form, lifestyle })} />
                <div className="coliving-form-actions"><button type="button" className="button button-outline" onClick={() => setExpanded(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>Send request</button></div>
              </form>
            )}
    </article>
  );
}

function RequestCard({ request, user, busy, onAction }) {
  const isHost = user.role === "admin" || recordId(request.hostId) === user.id;
  const isRequester = recordId(request.requesterId) === user.id;
  const listing = request.listingId || {};
  const pending = request.status === "pending";
  return (
    <article className="coliving-request-card">
      <div className="coliving-request-title">
        <div><span className={`coliving-request-status status-${request.status}`}>{request.status}</span><h3>{listing.title || "Roommate request"}</h3>
          <p>{isHost ? `From ${request.requesterId?.name || "a prospective roommate"}` : `Host: ${request.hostId?.name || "Room host"}`}{listing.location ? ` · ${listing.location}` : ""}</p></div>
        <span className="coliving-match"><Sparkles size={15} /><strong>{request.compatibilityScore}%</strong><small>lifestyle match</small></span>
      </div>
      <p className="coliving-request-message">{request.message}</p>
      {pending && isHost && <div className="coliving-actions"><button type="button" className="button button-primary" disabled={busy} onClick={() => onAction(request._id, "accepted")}>Accept roommate</button>
        <button type="button" className="button button-outline" disabled={busy} onClick={() => onAction(request._id, "declined")}>Decline</button></div>}
      {pending && isRequester && <div className="coliving-actions"><button type="button" className="button button-outline" disabled={busy} onClick={() => onAction(request._id, "withdrawn")}>Withdraw request</button></div>}
      <details className="coliving-request-history"><summary><Clock3 size={14} /> Request history ({request.history?.length || 0})</summary>
        <ol>{(request.history || []).map((entry, index) => <li key={`${entry.status}-${index}`}><strong>{entry.status}</strong><time>{dateLabel(entry.createdAt)}</time>{entry.message && <p>{entry.message}</p>}</li>)}</ol>
      </details>
    </article>
  );
}

export default function CoLiving() {
  const { user } = useAuth();
  const canList = ["customer", "agent"].includes(user?.role);
  const [filters, setFilters] = useState({ location: "", maxBudget: "", accommodationType: "" });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listingError, setListingError] = useState("");
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [listingForm, setListingForm] = useState({
    title: "", description: "", location: "", monthlyRent: "", accommodationType: "Private room",
    availableFrom: "", amenities: "", preferences: emptyLifestyle(),
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setListingError("");
    const params = new URLSearchParams();
    if (appliedFilters.location.trim()) params.set("location", appliedFilters.location.trim());
    if (appliedFilters.maxBudget) params.set("maxBudget", appliedFilters.maxBudget);
    if (appliedFilters.accommodationType) params.set("accommodationType", appliedFilters.accommodationType);
    const query = params.toString();
    try {
      const currentListings = await apiRequest(`/coliving${query ? `?${query}` : ""}`, { authenticated: false });
      setListings(currentListings);
      setOfflinePreview(false);
    } catch (requestError) {
      if (requestError.status === 0) {
        setListings(PREVIEW_ROOMS);
        setOfflinePreview(true);
        setError("");
        setListingError("");
        setLoading(false);
        return;
      }
      const message = requestError.message || "Could not load rooms.";
      setError(message);
      setListingError(message);
      setLoading(false);
      return;
    }

    try {
      if (user) {
        const [currentRequests, ownedListings] = await Promise.all([
          apiRequest("/coliving/requests/mine"),
          apiRequest("/coliving/mine"),
        ]);
        setRequests(currentRequests);
        setMyListings(ownedListings);
      } else {
        setRequests([]);
        setMyListings([]);
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load your co-living activity.");
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, user]);

  useEffect(() => { load(); }, [load]);

  const activeRequestIds = useMemo(() => new Set(requests
    .filter((request) => recordId(request.requesterId) === user?.id && request.status === "pending")
    .map((request) => recordId(request.listingId))), [requests, user?.id]);

  async function perform(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      await load();
    } catch (requestError) {
      setError(requestError.message || "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function createListing(event) {
    event.preventDefault();
    const body = {
      ...listingForm,
      monthlyRent: Number(listingForm.monthlyRent),
      amenities: listingForm.amenities.split(",").map((item) => item.trim()).filter(Boolean),
      availableFrom: listingForm.availableFrom,
    };
    await perform(async () => {
      await apiRequest("/coliving", { method: "POST", body });
      setShowForm(false);
      setListingForm({ title: "", description: "", location: "", monthlyRent: "", accommodationType: "Private room", availableFrom: "", amenities: "", preferences: emptyLifestyle() });
    }, "Your room listing is now available.");
  }

  async function createRequest(listingId, body) {
    return perform(() => apiRequest(`/coliving/${listingId}/requests`, { method: "POST", body }), "Roommate request sent. Your lifestyle match is in your activity below.");
  }

  async function updateRequest(requestId, status) {
    return perform(() => apiRequest(`/coliving/requests/${requestId}`, { method: "PATCH", body: { status } }), `Request ${status}.`);
  }

  async function updateListing(listingId, status) {
    return perform(() => apiRequest(`/coliving/${listingId}`, { method: "PATCH", body: { status } }), `Listing ${status}.`);
  }

  const incoming = requests.filter((request) => user && (user.role === "admin" || recordId(request.hostId) === user.id));
  const outgoing = requests.filter((request) => user && recordId(request.requesterId) === user.id);
  const ownedIds = useMemo(() => new Set(myListings.map((item) => item._id)), [myListings]);
  const visibleListings = useMemo(() => listings.filter((listing) => {
    const matchesLocation = !appliedFilters.location
      || listing.location.toLowerCase().includes(appliedFilters.location.trim().toLowerCase());
    const matchesBudget = !appliedFilters.maxBudget || listing.monthlyRent <= Number(appliedFilters.maxBudget);
    const matchesType = !appliedFilters.accommodationType || listing.accommodationType === appliedFilters.accommodationType;
    return matchesLocation && matchesBudget && matchesType;
  }), [listings, appliedFilters]);

  return (
    <main className="coliving-page">
      <section className="coliving-hero"><div className="content-width coliving-hero-layout">
        <div className="coliving-hero-inner">
          <span className="eyebrow"><HeartHandshake size={14} /> Find your people</span>
          <h1>Good homes feel<br /><span>better together.</span></h1>
          <p>Discover rooms and shared homes, compare practical lifestyle preferences, and connect through private roommate requests.</p>
          <div className="coliving-trust"><span><ShieldCheck size={16} /> Private in-app requests</span><span><Sparkles size={16} /> Transparent compatibility score</span></div>
        </div>
        <figure className="module-hero-visual coliving-hero-visual">
          <ImageWithFallback src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85" alt="Illustrative warm shared living room" />
          <figcaption><span className="module-visual-icon"><HeartHandshake size={17} /></span><span><strong>Space to feel at home</strong><small>Roommate-friendly shared living</small></span></figcaption>
        </figure>
      </div></section>
      <section className="content-width coliving-content">
        <div className="coliving-heading-row"><div><span className="eyebrow">CO-LIVING & ROOMMATES</span><h2>Find a room that fits</h2><p>Filter by area, monthly budget, or accommodation type.</p></div>
          {canList && <button className="button button-primary" type="button" onClick={() => setShowForm((value) => !value)} disabled={offlinePreview}>List a room</button>}
        </div>
        <form className="coliving-filter-bar" onSubmit={(event) => { event.preventDefault(); setAppliedFilters(filters); }}>
          <label>Location<input value={filters.location} maxLength="120" onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder="City or neighborhood" /></label>
          <label>Max monthly budget (PKR)<input type="number" min="0" max="2000000000" value={filters.maxBudget} onChange={(event) => setFilters({ ...filters, maxBudget: event.target.value })} placeholder="Any budget" /></label>
          <label>Accommodation<select value={filters.accommodationType} onChange={(event) => setFilters({ ...filters, accommodationType: event.target.value })}><option value="">All types</option>{TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
          <button type="submit" className="button button-outline">Apply filters</button>
        </form>

        {error && !listingError && <p className="coliving-error" role="alert">{error}</p>}
        {notice && <p className="coliving-success" role="status">{notice}</p>}
        {offlinePreview && <p className="coliving-preview-banner" role="status">Co-living preview · sample room cards are shown for browsing. Live listings and private requests appear when connected.</p>}

        {showForm && canList && !offlinePreview && (
          <form className="coliving-form" onSubmit={createListing}>
            <div className="coliving-form-heading"><div><span className="eyebrow">NEW ROOM LISTING</span><h2>Tell people about your place</h2></div><PawPrint size={21} /></div>
            <div className="coliving-listing-fields">
              <label>Listing title<input required minLength="4" maxLength="120" value={listingForm.title} onChange={(event) => setListingForm({ ...listingForm, title: event.target.value })} placeholder="e.g. Sunny private room near Gulberg" /></label>
              <label>Location<input required minLength="3" maxLength="240" value={listingForm.location} onChange={(event) => setListingForm({ ...listingForm, location: event.target.value })} placeholder="Neighborhood, city" /></label>
              <label>Monthly rent (PKR)<input type="number" required min="0" max="2000000000" value={listingForm.monthlyRent} onChange={(event) => setListingForm({ ...listingForm, monthlyRent: event.target.value })} /></label>
              <label>Accommodation type<select value={listingForm.accommodationType} onChange={(event) => setListingForm({ ...listingForm, accommodationType: event.target.value })}>{TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label>Available from<input type="date" min={minimumDate()} value={listingForm.availableFrom} onChange={(event) => setListingForm({ ...listingForm, availableFrom: event.target.value })} /></label>
              <label>Amenities, comma-separated<input value={listingForm.amenities} maxLength="600" onChange={(event) => setListingForm({ ...listingForm, amenities: event.target.value })} placeholder="Wi-Fi, furnished, parking" /></label>
              <label className="coliving-wide">Room and household description<textarea required minLength="10" maxLength="1000" rows="3" value={listingForm.description} onChange={(event) => setListingForm({ ...listingForm, description: event.target.value })} placeholder="Describe the room, shared spaces, and any practical details." /></label>
            </div>
            <strong className="coliving-field-heading">Roommate lifestyle preferences</strong>
            <LifestyleFields value={listingForm.preferences} onChange={(preferences) => setListingForm({ ...listingForm, preferences })} />
            <p className="coliving-privacy-note">Lifestyle information is only shared with people involved in a roommate request. No gender preference or public contact details are collected.</p>
            <div className="coliving-form-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>Publish room</button></div>
          </form>
        )}

        {loading ? <div className="coliving-loading" role="status"><span className="loading-spinner" /> Loading rooms…</div>
          : listingError ? <div className="coliving-empty"><span><RefreshCw size={22} /></span><h3>Room listings are unavailable</h3><p>{listingError}</p></div>
            : visibleListings.length === 0 ? <div className="coliving-empty"><span><BedDouble size={23} /></span><h3>No matching rooms right now</h3><p>Try widening your location or budget filters, or check back later.</p></div>
              : <div className="coliving-listing-grid">{visibleListings.map((listing) => <CoLivingCard key={listing._id} listing={listing} user={user} busy={offlinePreview || busy || activeRequestIds.has(listing._id)} onRequest={createRequest} previewOnly={offlinePreview} />)}</div>}

        {user && !offlinePreview && (
          <section className="coliving-activity">
            <div className="coliving-heading-row"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Roommate requests</h2><p>Review your connection requests and compatibility matches.</p></div></div>
            {myListings.length > 0 && <div className="coliving-owned"><h3>Your room listings</h3>{myListings.map((listing) => <article className="coliving-owned-row" key={listing._id}>
              <div><strong>{listing.title}</strong><span>{listing.status} · {listing.location}</span></div><div className="coliving-actions">
                {listing.status === "open" && <button type="button" className="button button-outline" disabled={busy} onClick={() => updateListing(listing._id, "paused")}>Pause</button>}
                {["paused", "withdrawn"].includes(listing.status) && <button type="button" className="button button-outline" disabled={busy} onClick={() => updateListing(listing._id, "open")}>Reopen</button>}
                {["open", "paused"].includes(listing.status) && <button type="button" className="button button-outline" disabled={busy} onClick={() => updateListing(listing._id, "withdrawn")}>Withdraw</button>}
              </div></article>)}</div>}
            {incoming.length > 0 && <div className="coliving-request-group"><h3>Requests for your rooms</h3>{incoming.map((request) => <RequestCard key={request._id} request={request} user={user} busy={busy} onAction={updateRequest} />)}</div>}
            {user.role !== "admin" && outgoing.length > 0 && <div className="coliving-request-group"><h3>Your roommate requests</h3>{outgoing.map((request) => <RequestCard key={`out-${request._id}`} request={request} user={user} busy={busy} onAction={updateRequest} />)}</div>}
            {!requests.length && !ownedIds.size && <div className="coliving-empty coliving-empty-compact"><span><HeartHandshake size={22} /></span><h3>No roommate activity yet</h3><p>Send a request to a host or list a room to get started.</p></div>}
          </section>
        )}
      </section>
    </main>
  );
}
