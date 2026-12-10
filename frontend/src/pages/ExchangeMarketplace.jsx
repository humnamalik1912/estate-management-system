import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, BadgeCheck, Clock3, Handshake, MapPin, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import { apiRequest } from "../services/apiClient.js";

const currency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

const PREVIEW_LISTINGS = [
  {
    _id: "preview-gulberg",
    preview: true,
    createdAt: "2026-01-15T00:00:00.000Z",
    propertyId: { name: "Sunny Gulberg Apartment", location: "Gulberg III, Lahore", type: "Apartment", transactionType: "Buy", amount: 18500000, bedrooms: 2 },
    desiredDescription: "Looking for a family home with a small garden in DHA or Model Town.",
    desiredType: "House",
    desiredLocation: "Lahore",
    ownerId: { name: "Sample owner" },
  },
  {
    _id: "preview-islamabad",
    preview: true,
    createdAt: "2026-01-12T00:00:00.000Z",
    propertyId: { name: "Two-Storey Bahria Home", location: "Bahria Town, Islamabad", type: "House", transactionType: "Buy", amount: 32000000, bedrooms: 4 },
    desiredDescription: "Interested in a modern apartment closer to central Islamabad, with parking.",
    desiredType: "Apartment",
    desiredLocation: "Islamabad",
    ownerId: { name: "Sample owner" },
  },
  {
    _id: "preview-karachi",
    preview: true,
    createdAt: "2026-01-08T00:00:00.000Z",
    propertyId: { name: "Coastal View Villa", location: "DHA Phase 8, Karachi", type: "Villa", transactionType: "Buy", amount: 48500000, bedrooms: 5 },
    desiredDescription: "Seeking a spacious house or villa in a family-friendly Karachi neighborhood.",
    desiredType: "Any",
    desiredLocation: "Karachi",
    ownerId: { name: "Sample owner" },
  },
];

function recordId(value) {
  return typeof value === "string" ? value : value?._id;
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Recently"
    : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function ExchangeListingCard({ listing, user, onPropose, disabled, previewOnly }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ offeredPropertyDescription: "", cashAdjustment: "0", message: "" });
  const property = listing.propertyId || {};

  async function submit(event) {
    event.preventDefault();
    await onPropose(listing._id, form);
    setShowForm(false);
    setForm({ offeredPropertyDescription: "", cashAdjustment: "0", message: "" });
  }

  return (
    <article className="exchange-listing-card">
      <div className="exchange-card-topline">
        <span className={listing.preview ? "exchange-preview-badge" : "exchange-status"}>
          {!listing.preview && <span />} {listing.preview ? "Sample preview" : "Open for proposals"}
        </span>
        <span className="exchange-card-date"><Clock3 size={14} /> {listing.preview ? "Example data" : dateLabel(listing.createdAt)}</span>
      </div>
      <div className="exchange-card-content">
        <div className="exchange-property-icon"><ArrowRightLeft size={22} /></div>
        <div className="exchange-card-title">
          <span className="eyebrow">PROPERTY OFFERED</span>
          <h2>{property.name || "Property exchange"}</h2>
          <p><MapPin size={15} /> {property.address || property.location || "Location not provided"}</p>
        </div>
      </div>
      <div className="exchange-property-facts">
        <span>{property.type || "Property"}</span>
        {property.transactionType && <span>For {property.transactionType.toLowerCase()}</span>}
        {property.bedrooms > 0 && <span>{property.bedrooms} bedrooms</span>}
        {(property.amount > 0 || property.monthlyRent > 0) && (
          <strong>{currency.format(property.transactionType === "Rent" ? property.monthlyRent : property.amount)}
            {property.transactionType === "Rent" ? " / mo" : ""}</strong>
        )}
        {property.verificationStatus === "verified" && <span className="exchange-verified"><BadgeCheck size={14} /> Verified</span>}
      </div>
      <div className="exchange-wanted">
        <span>LOOKING FOR</span>
        <p>{listing.desiredDescription}</p>
        <small>{listing.desiredType === "Any" ? "Any property type" : listing.desiredType}
          {listing.desiredLocation && ` · ${listing.desiredLocation}`}</small>
      </div>
      <div className="exchange-owner-line"><span>Listed by {listing.ownerId?.name || "Property owner"}</span></div>
      {previewOnly ? (
        <p className="exchange-preview-note">Example listing only. Live proposals are available when connected.</p>
      ) : !user ? (
        <Link className="button button-outline exchange-propose-button" to="/login">Log in to propose</Link>
      ) : !showForm ? (
        <button className="button button-primary exchange-propose-button" type="button" onClick={() => setShowForm(true)} disabled={disabled}>
          <Handshake size={16} /> Propose an exchange
        </button>
      ) : (
        <form className="exchange-form exchange-proposal-form" onSubmit={submit}>
          <label>What property are you offering?<textarea required minLength="10" maxLength="500" rows="3" value={form.offeredPropertyDescription} onChange={(event) => setForm({ ...form, offeredPropertyDescription: event.target.value })} placeholder="Describe the property, its location and key details." /></label>
          <label>Cash you would add (PKR)<input type="number" min="0" max="2000000000" step="1" value={form.cashAdjustment} onChange={(event) => setForm({ ...form, cashAdjustment: event.target.value })} /></label>
          <p className="exchange-form-hint">Property details are user-submitted and have not been independently verified.</p>
          <label>Message to the owner<textarea required minLength="10" maxLength="800" rows="3" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Explain why this exchange could work." /></label>
          <div className="exchange-form-actions">
            <button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={disabled}>Send proposal</button>
          </div>
        </form>
      )}
    </article>
  );
}

function ProposalHistory({ history = [] }) {
  if (!history.length) return null;
  return (
    <details className="exchange-history">
      <summary><Clock3 size={15} /> View proposal history ({history.length})</summary>
      <ol>
        {history.map((event, index) => (
          <li key={`${event.status}-${event.createdAt}-${index}`}>
            <div><strong>{event.status}</strong><time>{dateLabel(event.createdAt)}</time></div>
            {event.message && <p>{event.message}</p>}
            <small>{event.offeredPropertyDescription || "Property offer unchanged"}{event.cashAdjustment > 0 ? ` · ${currency.format(event.cashAdjustment)} cash adjustment` : ""}</small>
          </li>
        ))}
      </ol>
    </details>
  );
}

function ProposalCard({ proposal, user, onAction, busy }) {
  const isOwner = user?.role === "admin" || recordId(proposal.ownerId) === user?.id;
  const isProposer = recordId(proposal.proposerId) === user?.id;
  const listingProperty = proposal.listingId?.propertyId || {};
  const [countering, setCountering] = useState(false);
  const [counter, setCounter] = useState({ message: "", cashAdjustment: String(proposal.cashAdjustment || 0) });
  const active = ["pending", "countered"].includes(proposal.status);

  async function act(status, details = {}) {
    await onAction(proposal._id, { status, ...details });
    setCountering(false);
  }

  return (
    <article className="exchange-proposal-card">
      <div className="exchange-proposal-heading">
        <div><span className={`exchange-proposal-status status-${proposal.status}`}>{proposal.status}</span>
          <h3>{isOwner ? `Proposal for ${listingProperty.name || "your property"}` : `Your proposal for ${listingProperty.name || "property exchange"}`}</h3>
          <p>{isOwner ? `From ${proposal.proposerId?.name || "a buyer"}` : `Owner: ${proposal.ownerId?.name || "Property owner"}`}</p></div>
        <span className="exchange-cash-value">{proposal.cashAdjustment > 0 ? currency.format(proposal.cashAdjustment) : "No extra cash"}</span>
      </div>
      <p className="exchange-proposal-message">{proposal.message}</p>
      <div className="exchange-proposal-offer"><strong>Offered property{!proposal.offeredPropertyId && " · user-submitted, unverified"}</strong><span>{proposal.offeredPropertyId?.name || proposal.offeredPropertyDescription}</span>
        {proposal.offeredPropertyId?.location && <small><MapPin size={13} /> {proposal.offeredPropertyId.location}</small>}</div>
      {active && isOwner && (
        <div className="exchange-action-row">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => act("accepted")}>Accept exchange</button>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => act("rejected", { message: "Thank you for your proposal. I am unable to accept it." })}>Decline</button>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => setCountering((value) => !value)}>Counter-offer</button>
        </div>
      )}
      {active && isProposer && proposal.status === "countered" && (
        <div className="exchange-action-row">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => act("accepted")}>Accept counter-offer</button>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => act("withdrawn")}>Withdraw proposal</button>
        </div>
      )}
      {active && isProposer && proposal.status === "pending" && (
        <div className="exchange-action-row"><button type="button" className="button button-outline" disabled={busy} onClick={() => act("withdrawn")}>Withdraw proposal</button></div>
      )}
      {countering && isOwner && (
        <form className="exchange-form exchange-counter-form" onSubmit={(event) => { event.preventDefault(); act("countered", counter); }}>
          <label>Counter-offer message<textarea required minLength="10" maxLength="800" rows="3" value={counter.message} onChange={(event) => setCounter({ ...counter, message: event.target.value })} placeholder="Describe the terms you would accept." /></label>
          <label>Cash proposer would add (PKR)<input type="number" min="0" max="2000000000" step="1" value={counter.cashAdjustment} onChange={(event) => setCounter({ ...counter, cashAdjustment: event.target.value })} /></label>
          <button className="button button-primary" disabled={busy} type="submit">Send counter-offer</button>
        </form>
      )}
      <ProposalHistory history={proposal.history} />
    </article>
  );
}

export default function ExchangeMarketplace() {
  const { user } = useAuth();
  const canList = user?.role === "agent" || user?.role === "admin";
  const [listings, setListings] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listingError, setListingError] = useState("");
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showListingForm, setShowListingForm] = useState(false);
  const [listingForm, setListingForm] = useState({ propertyId: "", desiredDescription: "", desiredLocation: "", desiredType: "Any" });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setListingError("");
    try {
      const currentListings = await apiRequest("/exchanges", { authenticated: false });
      setListings(currentListings);
      setOfflinePreview(false);
    } catch (requestError) {
      if (requestError.status === 0) {
        setListings(PREVIEW_LISTINGS);
        setOfflinePreview(true);
        setError("");
        setListingError("");
        setLoading(false);
        return;
      }
      const message = requestError.message || "Could not load exchange listings.";
      setError(message);
      setListingError(message);
      setLoading(false);
      return;
    }

    try {
      if (user) {
        const currentProposals = await apiRequest("/exchanges/proposals/mine");
        setProposals(currentProposals);
        if (canList) {
          const [ownedListings, ownedProperties] = await Promise.all([
            apiRequest("/exchanges/mine"),
            apiRequest("/properties/mine"),
          ]);
          setMyListings(ownedListings);
          setProperties(ownedProperties);
        } else {
          setMyListings([]);
          setProperties([]);
        }
      } else {
        setProposals([]);
        setMyListings([]);
        setProperties([]);
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load exchange listings.");
    } finally {
      setLoading(false);
    }
  }, [user, canList]);

  useEffect(() => { refresh(); }, [refresh]);

  const proposalIds = useMemo(() => new Set(proposals
    .filter((item) => recordId(item.proposerId) === user?.id && ["pending", "countered"].includes(item.status))
    .map((item) => recordId(item.listingId))), [proposals, user?.id]);

  async function perform(action, successMessage) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "The exchange request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function createListing(event) {
    event.preventDefault();
    await perform(async () => {
      await apiRequest("/exchanges", { method: "POST", body: listingForm });
      setShowListingForm(false);
      setListingForm({ propertyId: "", desiredDescription: "", desiredLocation: "", desiredType: "Any" });
    }, "Your property exchange listing is live.");
  }

  async function createProposal(listingId, body) {
    if (!user) {
      setError("Log in to send an exchange proposal.");
      return;
    }
    if (proposalIds.has(listingId)) {
      setError("You already have an active proposal for this listing.");
      return;
    }
    return perform(() => apiRequest(`/exchanges/${listingId}/proposals`, { method: "POST", body }), "Your exchange proposal was sent.");
  }

  async function updateProposal(proposalId, body) {
    return perform(() => apiRequest(`/exchanges/proposals/${proposalId}`, { method: "PATCH", body }), "Exchange proposal updated.");
  }

  async function updateListing(listingId, status) {
    return perform(() => apiRequest(`/exchanges/${listingId}`, { method: "PATCH", body: { status } }), `Listing ${status}.`);
  }

  const received = proposals.filter((proposal) => user && (
    user.role === "admin" || recordId(proposal.ownerId) === user.id
  ));
  const sent = proposals.filter((proposal) => user && recordId(proposal.proposerId) === user.id);
  const ownedListingIds = new Set(myListings.map((listing) => listing._id));
  const visibleProposals = user?.role === "admin"
    ? proposals
    : user?.role === "agent"
      ? proposals
      : sent;
  const receivedProposals = user?.role === "admin" ? proposals : received;

  return (
    <main className="exchange-page">
      <section className="exchange-hero">
        <div className="content-width exchange-hero-layout">
          <div className="exchange-hero-inner">
            <span className="eyebrow"><ArrowRightLeft size={14} /> A smarter way to move</span>
            <h1>Find your next home<br /><span>through exchange.</span></h1>
            <p>Trade a property you own for one that fits your next chapter. Make a clear offer, negotiate directly, and keep every proposal in one place.</p>
            <p className="exchange-legal-note">An accepted proposal records agreement to proceed; legal title transfer and due diligence remain outside the platform.</p>
            <div className="exchange-hero-trust"><span><ShieldCheck size={16} /> Owner-controlled listings</span><span><Handshake size={16} /> Private proposal history</span></div>
          </div>
          <figure className="module-hero-visual exchange-hero-visual">
            <ImageWithFallback src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85" alt="Illustrative bright modern apartment interior" />
            <figcaption><span className="module-visual-icon"><ArrowRightLeft size={17} /></span><span><strong>A better-fit move</strong><small>Explore flexible property exchanges</small></span></figcaption>
          </figure>
        </div>
      </section>

      <section className="content-width exchange-content">
        <div className="exchange-section-heading">
          <div><span className="eyebrow">PROPERTY EXCHANGE</span><h2>Explore available exchanges</h2><p>Browse owner-listed properties and send a proposal that suits both sides.</p></div>
          <div className="exchange-heading-actions">
            <button className="button button-outline" onClick={refresh} type="button" disabled={loading}><RefreshCw size={15} /> Refresh</button>
            {canList && <button className="button button-primary" onClick={() => setShowListingForm((value) => !value)} type="button" disabled={offlinePreview}><Plus size={16} /> List a property</button>}
          </div>
        </div>

        {offlinePreview && <p className="exchange-preview-banner" role="status">Marketplace preview · sample listings are shown so you can explore the layout. Live listings and proposals appear when the service is connected.</p>}
        {error && !listingError && <p className="exchange-alert" role="alert">{error}</p>}
        {notice && <p className="exchange-notice" role="status">{notice}</p>}

        {showListingForm && canList && !offlinePreview && (
          <form className="exchange-form exchange-listing-form" onSubmit={createListing}>
            <div><span className="eyebrow">NEW EXCHANGE LISTING</span><h2>What would you like to trade?</h2></div>
            <div className="exchange-form-grid">
              <label>Your available property<select required value={listingForm.propertyId} onChange={(event) => setListingForm({ ...listingForm, propertyId: event.target.value })}>
                <option value="">Select a property</option>
                {properties.map((property) => <option key={property._id} value={property._id}>{property.name} · {property.location || property.address}</option>)}
              </select></label>
              <label>Preferred property type<select value={listingForm.desiredType} onChange={(event) => setListingForm({ ...listingForm, desiredType: event.target.value })}>
                {["Any", "House", "Villa", "Apartment", "Commercial"].map((type) => <option key={type}>{type}</option>)}
              </select></label>
              <label>Preferred area / city<input maxLength="240" value={listingForm.desiredLocation} onChange={(event) => setListingForm({ ...listingForm, desiredLocation: event.target.value })} placeholder="e.g. DHA, Lahore" /></label>
              <label className="exchange-form-wide">Describe what you are looking for<textarea required minLength="10" maxLength="800" rows="3" value={listingForm.desiredDescription} onChange={(event) => setListingForm({ ...listingForm, desiredDescription: event.target.value })} placeholder="Share your preferred size, location, amenities, or other requirements." /></label>
            </div>
            {properties.length === 0 && <p className="exchange-form-hint">Add an available property to your account before creating an exchange listing. <Link to="/dashboard/management">Manage properties</Link></p>}
            <div className="exchange-form-actions"><button className="button button-outline" type="button" onClick={() => setShowListingForm(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy || properties.length === 0}>Publish listing</button></div>
          </form>
        )}

        {loading ? <div className="exchange-loading" role="status"><span className="loading-spinner" /> Loading exchange listings…</div>
          : listingError ? <div className="exchange-empty"><span><RefreshCw size={22} /></span><h3>Exchange listings are unavailable</h3><p>{listingError}</p></div>
          : listings.length === 0 ? (
            <div className="exchange-empty"><span><ArrowRightLeft size={24} /></span><h3>No exchange listings yet</h3><p>When owners list properties for exchange, you’ll find them here.</p>
              {!user && <Link className="button button-primary" to="/login">Log in to get started</Link>}</div>
          ) : (
            <div className="exchange-listing-grid">            {listings.map((listing) => (
              <ExchangeListingCard
                key={listing._id}
                listing={listing}
                user={user}
                disabled={offlinePreview || busy || proposalIds.has(listing._id) || recordId(listing.ownerId) === user?.id}
                previewOnly={offlinePreview}
                onPropose={createProposal}
              />
            ))}</div>
          )}

        {user && !offlinePreview && (
          <section className="exchange-personal-area">
            <div className="exchange-section-heading"><div><span className="eyebrow">YOUR EXCHANGE ACTIVITY</span><h2>Proposals and history</h2><p>Track responses, negotiate terms, or close your own listing.</p></div></div>
            {canList && myListings.length > 0 && (
              <div className="exchange-owned-listings">
                <h3>Your listings</h3>
                {myListings.map((listing) => (
                  <article className="exchange-owned-row" key={listing._id}>
                    <div><strong>{listing.propertyId?.name || "Property exchange listing"}</strong><span>{listing.status} · Wanting {listing.desiredType === "Any" ? "any type" : listing.desiredType}</span></div>
                    <div className="exchange-owned-actions">{listing.status === "open" && <button className="button button-outline" type="button" onClick={() => updateListing(listing._id, "paused")} disabled={busy}>Pause</button>}
                      {["paused", "withdrawn"].includes(listing.status) && <button className="button button-outline" type="button" onClick={() => updateListing(listing._id, "open")} disabled={busy}>Relist</button>}
                      {["open", "paused"].includes(listing.status) && <button className="button button-outline" type="button" onClick={() => updateListing(listing._id, "withdrawn")} disabled={busy}>Withdraw listing</button>}</div>
                  </article>
                ))}
              </div>
            )}
            {receivedProposals.length > 0 && (
              <div className="exchange-proposal-group"><h3>Received proposals</h3>{receivedProposals.map((proposal) => (
                <ProposalCard key={proposal._id} proposal={proposal} user={user} onAction={updateProposal} busy={busy} />
              ))}</div>
            )}
            {user.role !== "admin" && sent.length > 0 && (
              <div className="exchange-proposal-group"><h3>Sent proposals</h3>{sent.map((proposal) => (
                <ProposalCard key={`sent-${proposal._id}`} proposal={proposal} user={user} onAction={updateProposal} busy={busy} />
              ))}</div>
            )}
            {visibleProposals.length === 0 && receivedProposals.length === 0 && !ownedListingIds.size && (
              <div className="exchange-empty exchange-empty-compact"><span><Handshake size={22} /></span><h3>No exchange activity yet</h3><p>Send a proposal from an available listing or create an exchange listing of your own.</p></div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
