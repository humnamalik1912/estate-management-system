import {
  ArrowUpRight,
  Bath,
  BedDouble,
  Heart,
  MapPin,
  Maximize,
  Scale,
  ShieldCheck
} from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "./ImageWithFallback.jsx";

export default function PropertyCard({ property, favorite, onToggleFavorite, compared = false, onToggleCompare, view = "grid" }) {
  const tag = property.tag || "Listing";
  return (
    <article className={`property-card ${view === "list" ? "property-card-list" : ""}`}>
      <div className="property-image">
        <ImageWithFallback src={property.image} alt={property.title} loading="lazy" />
        <span className={`property-tag tag-${tag.toLowerCase()}`}>{tag}</span>
        {property.verified && <span className="verified-badge"><ShieldCheck size={13} /> Verified</span>}
        <div className="property-image-actions">
          {onToggleCompare && <button className={`compare-btn ${compared ? "is-compared" : ""}`} type="button" aria-label={compared ? `Remove ${property.title} from compare` : `Compare ${property.title}`} aria-pressed={compared} onClick={() => onToggleCompare(property.id)}><Scale aria-hidden="true" /></button>}
          {onToggleFavorite && <button
            className={`favorite-btn ${favorite ? "is-favorite" : ""}`}
            type="button"
            aria-label={favorite ? `Remove ${property.title} from favourites` : `Add ${property.title} to favourites`}
            aria-pressed={favorite}
            onClick={() => onToggleFavorite(property.id)}
          >
            <Heart aria-hidden="true" />
          </button>}
        </div>
      </div>
      <div className="property-content">
        <div className="property-card-meta">
          <span className="property-type">{property.type}</span>
          <span className="property-price">{property.price}</span>
        </div>
        <h3><Link to={`/property/${property.id}`}>{property.title}</Link></h3>
        <p className="property-location"><MapPin aria-hidden="true" /> {property.location}</p>
        <div className="property-features">
          {property.beds > 0 && <span><BedDouble aria-hidden="true" /> {property.beds} beds</span>}
          <span><Bath aria-hidden="true" /> {property.baths} baths</span>
          <span><Maximize aria-hidden="true" /> {Number(property.area).toLocaleString()} sqft</span>
        </div>
        <div className="property-bottom">
          <span className="property-card-note">{property.ownerEmail ? "Your listing" : "EstateHub listing"} <span aria-hidden="true">·</span> {property.status || "Available"}</span>
          <Link to={`/property/${property.id}`} className="property-view-link" aria-label={`View ${property.title}`}>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
