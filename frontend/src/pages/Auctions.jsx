import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, Clock3, Gavel, MapPin, RefreshCw, ShieldCheck, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import { apiRequest } from "../services/apiClient.js";

const currency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const PREVIEW_AUCTIONS = [
  {
    _id: "preview-auction-lahore",
    preview: true,
    status: "live",
    startingPrice: 12500000,
    minimumIncrement: 250000,
    currentHighestBid: 13750000,
    minimumBid: 14000000,
    startsAt: "2026-12-01T10:00:00.000Z",
    closesAt: "2026-12-24T18:00:00.000Z",
    bidHistory: [
      { bidNumber: 1, amount: 12500000, createdAt: "2026-12-02T10:00:00.000Z" },
      { bidNumber: 2, amount: 13000000, createdAt: "2026-12-04T11:30:00.000Z" },
      { bidNumber: 3, amount: 13750000, createdAt: "2026-12-06T09:15:00.000Z" },
    ],
    propertyId: { name: "Canal View Family Apartment", address: "Johar Town, Lahore", location: "Johar Town, Lahore", type: "Apartment", bedrooms: 3, transactionType: "Buy", verificationStatus: "verified" },
    ownerId: { name: "Sample owner" },
  },
  {
    _id: "preview-auction-islamabad",
    preview: true,
    status: "live",
    startingPrice: 28000000,
    minimumIncrement: 500000,
    currentHighestBid: 0,
    minimumBid: 28000000,
    startsAt: "2026-12-08T10:00:00.000Z",
    closesAt: "2026-12-29T18:00:00.000Z",
    bidHistory: [],
    propertyId: { name: "Bahria Garden Townhouse", address: "Bahria Town, Islamabad", location: "Bahria Town, Islamabad", type: "House", bedrooms: 4, transactionType: "Buy" },
    ownerId: { name: "Sample owner" },
  },
];

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not set" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function Countdown({ closesAt, status }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (status !== "live") return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status]);
  if (status !== "live") return <span className="auction-countdown">{status}</span>;
  const milliseconds = new Date(closesAt).getTime() - now;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return <span className="auction-countdown auction-countdown-closed">Closing</span>;
  const totalSeconds = Math.floor(milliseconds / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return <span className="auction-countdown"><Clock3 size={14} /> {days ? `${days}d ` : ""}{String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</span>;
}

function AuctionCard({ auction, user, busy, onBid, previewOnly, onError }) {
  const [expanded, setExpanded] = useState(false);
  const [details, setDetails] = useState(auction);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [amount, setAmount] = useState(String(auction.minimumBid));
  const property = auction.propertyId || {};
  const isOwner = user && (user.role === "admin" || String(auction.ownerId?._id || auction.ownerId) === user.id);
  const canBid = ["customer", "agent"].includes(user?.role) && !isOwner;

  useEffect(() => {
    setAmount(String(auction.minimumBid));
    if (!expanded) setDetails(auction);
  }, [auction, expanded]);

  async function toggleDetails() {
    if (!expanded && !previewOnly) {
      setLoadingDetails(true);
      try {
        const result = await apiRequest(`/auctions/${auction._id}`, { authenticated: false });
        setDetails(result.auction);
        setAmount(String(result.auction.minimumBid));
      } catch (requestError) {
        onError(requestError.message || "Auction details could not be loaded.");
      } finally {
        setLoadingDetails(false);
      }
    }
    setExpanded((value) => !value);
  }

  async function submitBid(event) {
    event.preventDefault();
    await onBid(auction._id, Number(amount));
  }

  return (
    <article className="auction-card">
      <div className="auction-card-topline">
        <span className={auction.preview ? "auction-preview-badge" : `auction-status status-${auction.status}`}>
          {auction.preview ? "Sample preview" : auction.status}
        </span>
        <Countdown closesAt={auction.closesAt} status={auction.status} />
      </div>
      <div className="auction-property-heading">
        <span className="auction-property-icon"><Gavel size={21} /></span>
        <div><h2>{property.name || "Property auction"}</h2><p><MapPin size={14} /> {property.address || property.location || "Location not provided"}</p></div>
      </div>
      <div className="auction-facts">
        <div><span>Starting price</span><strong>{currency.format(auction.startingPrice)}</strong></div>
        <div><span>Current highest bid</span><strong>{auction.currentHighestBid > 0 ? currency.format(auction.currentHighestBid) : "No bids yet"}</strong></div>
        <div><span>Minimum next bid</span><strong>{currency.format(auction.minimumBid)}</strong></div>
      </div>
      <div className="auction-property-meta"><span>{property.type || "Property"}{property.bedrooms ? ` · ${property.bedrooms} bedrooms` : ""}</span>
        {property.verificationStatus === "verified" && <span className="auction-verified"><BadgeCheck size={14} /> Verified property</span>}</div>
      <div className="auction-close-date"><Clock3 size={14} /> Closes {dateLabel(auction.closesAt)}</div>
      {previewOnly ? <p className="auction-preview-note">Example auction only. Bidding is enabled when the service is connected.</p>
        : canBid && auction.status === "live" && (
          <form className="auction-bid-form" onSubmit={submitBid}>
            <label htmlFor={`bid-${auction._id}`}>Your bid (PKR)</label>
            <div><input id={`bid-${auction._id}`} type="number" min={auction.minimumBid} max="2000000000" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} required />
              <button type="submit" className="button button-primary" disabled={busy}>Place bid</button></div>
            <small>Minimum increment: {currency.format(auction.minimumIncrement)} · Your identity is not displayed publicly.</small>
          </form>
        )}
      {!user && !previewOnly && <Link className="button button-outline auction-login" to="/login">Log in to bid</Link>}
      {isOwner && auction.status !== "closed" && auction.status !== "cancelled" && !previewOnly && auction.currentHighestBid === 0 && (
        <button className="button button-outline auction-cancel" type="button" disabled={busy} onClick={() => onBid(auction._id, null, true)}>Cancel auction</button>
      )}
      <button className="auction-details-toggle" type="button" onClick={toggleDetails} aria-expanded={expanded}>
        {loadingDetails ? "Loading bid history…" : expanded ? "Hide bidding history" : `View auction & bid history (${auction.bidHistory?.length || "details"})`}
      </button>
      {expanded && (
        <div className="auction-details">
          <div className="auction-description"><span>PROPERTY DETAILS</span><p>{property.description || `${property.type || "Property"} offered for auction in ${property.location || property.address || "Pakistan"}.`}</p>
            <small>Hosted by {auction.ownerId?.name || "Property owner"} · Starts {dateLabel(auction.startsAt)}</small></div>
          <h3>Bidding history</h3>
          {details.bidHistory?.length ? <ol className="auction-bid-history">{details.bidHistory.slice().reverse().map((bid) => <li key={`${bid.bidNumber}-${bid.createdAt}`}><span>Bidder {String(bid.bidNumber).padStart(2, "0")}</span><strong>{currency.format(bid.amount)}</strong><time>{dateLabel(bid.createdAt)}</time></li>)}</ol>
            : <p className="auction-no-bids">No bids yet. The starting price is the minimum first bid.</p>}
        </div>
      )}
    </article>
  );
}

export default function Auctions() {
  const { user } = useAuth();
  const canCreate = user?.role === "agent" || user?.role === "admin";
  const [auctions, setAuctions] = useState([]);
  const [myAuctions, setMyAuctions] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ propertyId: "", startingPrice: "", minimumIncrement: "", startsAt: "", closesAt: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const currentAuctions = await apiRequest("/auctions", { authenticated: false });
      setAuctions(currentAuctions);
      setOfflinePreview(false);
    } catch (requestError) {
      if (requestError.status === 0) {
        setAuctions(PREVIEW_AUCTIONS);
        setOfflinePreview(true);
        setError("");
        setLoading(false);
        return;
      }
      setError(requestError.message || "Auctions could not be loaded.");
      setLoading(false);
      return;
    }
    try {
      if (user) {
        if (canCreate) {
          const [currentMine, ownedProperties] = await Promise.all([
            apiRequest("/auctions/mine"),
            apiRequest("/properties/mine"),
          ]);
          setMyAuctions(currentMine);
          setProperties(ownedProperties.filter((property) => property.status === "available"));
        } else {
          setMyAuctions([]);
          setProperties([]);
        }
      } else {
        setMyAuctions([]);
        setProperties([]);
      }
    } catch (requestError) {
      setError(requestError.message || "Your auction activity could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [user, canCreate]);

  useEffect(() => { load(); }, [load]);

  const visibleAuctions = useMemo(() => auctions.filter((auction) => filter === "all" || auction.status === filter), [auctions, filter]);

  async function perform(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      await load();
    } catch (requestError) {
      setError(requestError.message || "The auction request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function createAuction(event) {
    event.preventDefault();
    const body = {
      propertyId: form.propertyId,
      startingPrice: Number(form.startingPrice),
      minimumIncrement: Number(form.minimumIncrement),
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : new Date().toISOString(),
      closesAt: new Date(form.closesAt).toISOString(),
    };
    await perform(async () => {
      await apiRequest("/auctions", { method: "POST", body });
      setShowForm(false);
      setForm({ propertyId: "", startingPrice: "", minimumIncrement: "", startsAt: "", closesAt: "" });
    }, "Your property auction is now listed.");
  }

  async function submitBid(auctionId, amount, cancel = false) {
    if (cancel) return perform(() => apiRequest(`/auctions/${auctionId}`, { method: "PATCH", body: { status: "cancelled" } }), "Auction cancelled.");
    return perform(() => apiRequest(`/auctions/${auctionId}/bids`, { method: "POST", body: { amount } }), "Your bid has been placed.");
  }

  const liveCount = auctions.filter((auction) => auction.status === "live").length;
  return (
    <main className="auction-page">
      <section className="auction-hero"><div className="content-width auction-hero-layout">
        <div className="auction-hero-inner">
          <span className="eyebrow"><Gavel size={14} /> A fair and transparent marketplace</span>
          <h1>Find value.<br /><span>Make your bid.</span></h1>
          <p>Explore timed property auctions with clear starting prices, minimum bid steps, and public bidding history.</p>
          <div className="auction-trust"><span><ShieldCheck size={16} /> Private bidder identities</span><span><TrendingUp size={16} /> Server-validated offers</span></div>
        </div>
        <figure className="module-hero-visual auction-hero-visual">
          <ImageWithFallback src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85" alt="Illustrative modern home available for auction" />
          <figcaption><span className="module-visual-icon"><Gavel size={17} /></span><span><strong>Every bid, clearly tracked</strong><small>Explore homes with confidence</small></span></figcaption>
        </figure>
      </div></section>
      <section className="content-width auction-content">
        <div className="auction-heading-row"><div><span className="eyebrow">PROPERTY AUCTIONS</span><h2>Live and upcoming auctions</h2><p>{liveCount} auction{liveCount === 1 ? "" : "s"} currently open for bidding.</p></div>
          <div className="auction-heading-actions"><button className="button button-outline" type="button" onClick={load} disabled={loading}><RefreshCw size={15} /> Refresh</button>
            {canCreate && <button className="button button-primary" type="button" disabled={offlinePreview} onClick={() => setShowForm((value) => !value)}>Create auction</button>}</div>
        </div>
        {offlinePreview && <p className="auction-preview-banner" role="status">Auction preview · sample auctions are shown to explore the layout. Live bids and auction results appear when connected.</p>}
        {error && <p className="auction-error" role="alert">{error}</p>}
        {notice && <p className="auction-success" role="status">{notice}</p>}
        <div className="auction-filter-tabs" role="group" aria-label="Filter auctions">
          {[["all", "All"], ["live", "Live"], ["scheduled", "Upcoming"], ["closed", "Closed"]].map(([value, label]) => <button key={value} type="button" className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}
        </div>
        {showForm && canCreate && !offlinePreview && <form className="auction-create-form" onSubmit={createAuction}>
          <div><span className="eyebrow">NEW PROPERTY AUCTION</span><h2>Set your auction terms</h2></div>
          <div className="auction-create-grid">
            <label>Available property<select required value={form.propertyId} onChange={(event) => setForm({ ...form, propertyId: event.target.value })}><option value="">Select a property</option>{properties.map((property) => <option key={property._id} value={property._id}>{property.name} · {property.location || property.address}</option>)}</select></label>
            <label>Starting price (PKR)<input type="number" min="1" max="2000000000" step="1" required value={form.startingPrice} onChange={(event) => setForm({ ...form, startingPrice: event.target.value })} /></label>
            <label>Minimum bid increment (PKR)<input type="number" min="1" max="2000000000" step="1" required value={form.minimumIncrement} onChange={(event) => setForm({ ...form, minimumIncrement: event.target.value })} /></label>
            <label>Start time (optional)<input type="datetime-local" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></label>
            <label>Closing time<input type="datetime-local" required min={new Date().toISOString().slice(0, 16)} value={form.closesAt} onChange={(event) => setForm({ ...form, closesAt: event.target.value })} /></label>
          </div>
          {!properties.length && <p className="auction-help">Add an available property to your account before creating an auction.</p>}
          <div className="auction-form-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={busy || !properties.length}>Publish auction</button></div>
        </form>}
        {loading ? <div className="auction-loading" role="status"><span className="loading-spinner" /> Loading auctions…</div>
          : visibleAuctions.length === 0 ? <div className="auction-empty"><span><Gavel size={23} /></span><h3>No auctions in this category</h3><p>Choose another filter or check back as new properties are listed.</p></div>
            : <div className="auction-grid">{visibleAuctions.map((auction) => <AuctionCard key={auction._id} auction={auction} user={user} busy={busy || offlinePreview} onBid={submitBid} previewOnly={offlinePreview} onError={setError} />)}</div>}
        {user && !offlinePreview && myAuctions.length > 0 && <section className="auction-owner-activity"><span className="eyebrow">OWNER DASHBOARD</span><h2>Your auctions</h2>
          {myAuctions.map((auction) => <div className="auction-owned-row" key={auction._id}><div><strong>{auction.propertyId?.name || "Property auction"}</strong><span>{auction.status} · Closes {dateLabel(auction.closesAt)}</span></div><strong>{auction.currentHighestBid > 0 ? currency.format(auction.currentHighestBid) : "No bids yet"}</strong></div>)}
        </section>}
        <p className="auction-legal-note">Bids are recorded as marketplace activity and do not transfer legal property ownership. Verify all documents and terms before proceeding.</p>
      </section>
    </main>
  );
}
