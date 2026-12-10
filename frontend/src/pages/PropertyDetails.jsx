import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  MapPin,
  Maximize,
  Phone,
  Heart,
  Scale,
  Share2
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";
import { apiRequest } from "../services/apiClient.js";

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { properties, favorites, compareIds, toggleFavorite, toggleCompare, markViewed, scheduleVisit } = useEstate();
  const property = properties.find((item) => String(item.id) === id);
  const [activeImage, setActiveImage] = useState(0);
  const [shareStatus, setShareStatus] = useState("");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [booking, setBooking] = useState({ date: "", time: "", contactName: user?.name || "", contactPhone: user?.phone || "" });
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const isServerProperty = /^[a-f\d]{24}$/i.test(String(id));

  useEffect(() => {
    if (!isServerProperty || !bookingOpen || !booking.date) {
      setAvailableSlots([]);
      setAvailabilityMessage("");
      return undefined;
    }
    let active = true;
    apiRequest(`/visits/availability/${id}?date=${encodeURIComponent(booking.date)}`)
      .then((result) => {
        if (active) {
          setAvailableSlots(result.slots);
          setAvailabilityMessage(result.slots.length ? "" : "No available slots for this date.");
        }
      })
      .catch((error) => {
        if (active) {
          setAvailableSlots([]);
          setAvailabilityMessage(error.message);
        }
      });
    return () => { active = false; };
  }, [booking.date, bookingOpen, id, isServerProperty]);

  useEffect(() => {
    if (property) markViewed(property.id);
  }, [id]);

  if (!property) {
    return (
      <main className="content-width section-block">
        <div className="empty-state"><h1>This place is no longer in our collection.</h1>
          <Link to="/properties" className="button button-primary">Browse properties <ArrowRight size={17} /></Link></div>
      </main>
    );
  }

  const gallery = property.gallery?.length ? property.gallery : [property.image];
  const sameTypeProperties = properties.filter((item) => item.id !== property.id && item.type === property.type);
  const similarProperties = (sameTypeProperties.length
    ? sameTypeProperties
    : properties.filter((item) => item.id !== property.id)
  ).slice(0, 3);
  const contactSubject = encodeURIComponent(`I'd like to arrange a visit: ${property.title}`);
  const firstVisitDate = new Date();
  firstVisitDate.setDate(firstVisitDate.getDate() + 1);
  const minimumDate = new Date(firstVisitDate.getTime() - firstVisitDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function changeImage(direction) {
    setActiveImage((current) => (current + direction + gallery.length) % gallery.length);
  }

  async function shareListing() {
    try {
      if (navigator.share) {
        await navigator.share({ title: property.title, url: window.location.href });
        setShareStatus("Listing shared.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus("Link copied.");
      } else {
        setShareStatus("Sharing is not available in this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setShareStatus("Couldn't share this link. You can copy the page URL from your browser.");
    }
  }

  async function submitVisitRequest(event) {
    event.preventDefault();
    setBookingError("");
    setBookingSuccess("");
    try {
      const visit = await scheduleVisit({ propertyId: property.id, ...booking });
      setBookingSuccess(visit.serverManaged
        ? "Your visit request was sent to the property owner."
        : "Your request was saved in this browser; it has not been sent to an agent.");
      setBooking((current) => ({ ...current, date: "", time: "" }));
    } catch (error) {
      setBookingError(error.message);
    }
  }

  return (
    <main className="page-main">
      <section className="content-width detail-content">
        <Link to="/properties" className="back-link"><ArrowLeft size={16} /> Back to properties</Link>
        <div className="detail-heading">
          <div><span className={`property-tag tag-${(property.tag || "Listing").toLowerCase()}`}>{property.tag || "Listing"}</span>
            <span className={`availability-badge availability-${(property.status || "Available").toLowerCase().replace(/\s+/g, "-")}`}>{property.status || "Available"}</span>
            <h1>{property.title}</h1><p className="property-location"><MapPin aria-hidden="true" /> {property.location}</p></div>
          <div className="detail-heading-price"><span>Asking price</span><strong>{property.price}</strong>
            <div className="detail-actions">
              <button type="button" className={`detail-action ${favorites.includes(property.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(property.id)} aria-pressed={favorites.includes(property.id)}><Heart size={16} /> {favorites.includes(property.id) ? "Saved" : "Save"}</button>
              <button type="button" className={`detail-action ${compareIds.includes(property.id) ? "is-compared" : ""}`} onClick={() => toggleCompare(property.id)} aria-pressed={compareIds.includes(property.id)}><Scale size={16} /> Compare</button>
              <button type="button" className="share-button" onClick={shareListing}><Share2 size={16} /> Share</button>
            </div>{shareStatus && <span className="share-status" role="status">{shareStatus}</span>}</div>
        </div>

        <div className="gallery-layout">
          <div className="gallery-main">
            <ImageWithFallback src={gallery[activeImage]} alt={`${property.title} — photo ${activeImage + 1}`} />
            <button type="button" className="gallery-control gallery-prev" aria-label="Previous photo" onClick={() => changeImage(-1)}><ChevronLeft /></button>
            <button type="button" className="gallery-control gallery-next" aria-label="Next photo" onClick={() => changeImage(1)}><ChevronRight /></button>
            <span className="gallery-counter">{activeImage + 1} / {gallery.length}</span>
          </div>
          <div className="gallery-thumbnails">
            {gallery.slice(0, 2).map((image, index) => (
              <button type="button" key={image} className={index === activeImage ? "active" : ""} onClick={() => setActiveImage(index)} aria-label={`Show property photo ${index + 1}`}>
                <ImageWithFallback src={image} alt="" />
              </button>
            ))}
            <button type="button" className="gallery-more" onClick={() => setActiveImage((activeImage + 1) % gallery.length)} aria-label="Show next property photo">
              <ImageWithFallback src={gallery[2] || property.image} alt="" /><span>+{Math.max(gallery.length - 2, 1)} photos</span>
            </button>
          </div>
        </div>

        <div className="detail-columns">
          <div className="detail-main-column">
            <div className="detail-highlights">
              {property.beds > 0 && <div><BedDouble /><strong>{property.beds}</strong><span>Bedrooms</span></div>}
              <div><Bath /><strong>{property.baths}</strong><span>Bathrooms</span></div>
              <div><Maximize /><strong>{Number(property.area).toLocaleString()}</strong><span>Square feet</span></div>
            </div>
            <section className="detail-section"><span className="eyebrow">ABOUT THIS PLACE</span><h2>A closer look</h2><p>{property.description}</p></section>
            <section className="detail-section"><span className="eyebrow">THOUGHTFUL DETAILS</span><h2>Features & amenities</h2>
              <div className="amenity-grid">{(property.amenities || []).map((amenity) => <span key={amenity}><Check size={16} /> {amenity}</span>)}</div>
            </section>
            <section className="detail-section"><span className="eyebrow">PROPERTY AT A GLANCE</span><h2>Specifications</h2>
              <dl className="specification-list"><div><dt>Property type</dt><dd>{property.type}</dd></div><div><dt>Floor area</dt><dd>{Number(property.area).toLocaleString()} sqft</dd></div>
                <div><dt>Year built</dt><dd>{property.yearBuilt}</dd></div><div><dt>Furnishing</dt><dd>{property.furnishing}</dd></div>
                <div><dt>Location</dt><dd>{property.location}</dd></div><div><dt>Listing status</dt><dd>{property.status || "Available"}</dd></div>
                <div><dt>Verification</dt><dd>{property.verified ? "Verified listing" : "Not verified"}</dd></div></dl>
            </section>
          </div>
          <aside className="agent-contact-card">
            <span className="eyebrow">HERE TO HELP</span><h2>Want to see it in person?</h2>
            <p>Talk with an EstateHub property advisor about this sample listing.</p>
            <div className="agent-contact-profile"><span className="agent-avatar agent-blue">EH</span><span><strong>EstateHub property team</strong><small>Local property advisors</small></span></div>
            <Link to={`/contact?subject=${contactSubject}`} className="button button-primary"><Phone size={17} /> Contact the team</Link>
            <button type="button" className="button button-outline" disabled={property.status === "Sold"} onClick={() => { setBookingOpen((open) => !open); setBookingSuccess(""); }}><CalendarDays size={17} /> {bookingOpen ? "Close visit request" : "Schedule a visit"}</button>
            {bookingOpen && (user ? (
              <form className="visit-request-form" onSubmit={submitVisitRequest}>
                <p>Choose a time and provide your contact details. Sample properties save locally; server-managed properties send a request to the owner.</p>
                <label>Date<input type="date" min={minimumDate} value={booking.date} onChange={(event) => setBooking((current) => ({ ...current, date: event.target.value, time: "" }))} required /></label>
                <label>Contact name<input value={booking.contactName} onChange={(event) => setBooking((current) => ({ ...current, contactName: event.target.value }))} required minLength={2} maxLength={100} /></label>
                <label>Contact phone<input type="tel" value={booking.contactPhone} onChange={(event) => setBooking((current) => ({ ...current, contactPhone: event.target.value }))} required minLength={7} maxLength={24} /></label>
                <label>Preferred time<select value={booking.time} onChange={(event) => setBooking((current) => ({ ...current, time: event.target.value }))} required disabled={isServerProperty && !availableSlots.length}><option value="">Choose a time</option>
                  {(isServerProperty ? availableSlots : ["Morning", "Afternoon", "Evening"]).map((slot) => <option value={slot} key={slot}>{slot === "Morning" ? "Morning (9am–12pm)" : slot === "Afternoon" ? "Afternoon (12pm–4pm)" : "Evening (4pm–7pm)"}</option>)}
                </select></label>
                {availabilityMessage && <p className="form-message form-message-info" role="status">{availabilityMessage}</p>}
                {bookingError && <p className="form-message form-message-error" role="alert">{bookingError}</p>}
                {bookingSuccess && <p className="form-message form-message-success" role="status">{bookingSuccess}</p>}
                <button className="button button-primary" type="submit">Save visit request</button>
                {bookingSuccess && <button className="text-button" type="button" onClick={() => navigate("/dashboard/visits")}>View my visits</button>}
              </form>
            ) : <p className="agent-contact-note"><Clock3 size={15} /> <Link to="/login">Sign in</Link> to save a visit request in your demo dashboard.</p>)}
            <div className="agent-contact-note"><Clock3 size={15} /> Demo requests are saved locally, not sent to an agent</div>
            <a href="mailto:info@estatehub.com" className="agent-email"><Mail size={15} /> info@estatehub.com</a>
          </aside>
        </div>
      </section>

      {similarProperties.length > 0 && <Reveal><section className="section-block similar-section"><div className="content-width">
        <div className="section-heading"><div><span className="eyebrow">KEEP EXPLORING</span><h2>Similar <span>places.</span></h2></div><Link to="/properties" className="text-link">View all <ArrowRight size={17} /></Link></div>
        <div className="property-grid">        {similarProperties.map((item) => <PropertyCard key={item.id} property={item} favorite={favorites.includes(item.id)} onToggleFavorite={toggleFavorite} compared={compareIds.includes(item.id)} onToggleCompare={toggleCompare} />)}</div>
      </div></section></Reveal>}
    </main>
  );
}
