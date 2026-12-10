import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  Grid2X2,
  Heart,
  List,
  MapPin,
  Search,
  SlidersHorizontal,
  Scale,
  X
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import PropertyCard from "../components/PropertyCard.jsx";
import PropertyMap from "../components/PropertyMap.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";
import PropertyTools from "./PropertyTools.jsx";

export default function Properties() {
  const { properties, favorites, compareIds, toggleFavorite, toggleCompare } = useEstate();
  const [params, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("location") || "");
  const [type, setType] = useState(params.get("type") || "All");
  const [transaction, setTransaction] = useState(params.get("transaction") || "Buy");
  const [minPrice, setMinPrice] = useState(() => {
    const value = params.get("minPrice");
    return value ? String(Number(value) / (params.get("transaction") === "Rent" ? 1 : 10000000)) : "";
  });
  const [maxPrice, setMaxPrice] = useState(() => {
    const value = params.get("maxPrice");
    return value ? String(Number(value) / (params.get("transaction") === "Rent" ? 1 : 10000000)) : "";
  });
  const [bedrooms, setBedrooms] = useState("any");
  const [bathrooms, setBathrooms] = useState("any");
  const [availability, setAvailability] = useState("any");
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState("grid");
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);
  const [compareMessage, setCompareMessage] = useState("");

  useEffect(() => {
    setSearch(params.get("location") || "");
    setType(params.get("type") || "All");
    const nextTransaction = params.get("transaction") || "Buy";
    setTransaction(nextTransaction);
    setMinPrice(params.get("minPrice") ? String(Number(params.get("minPrice")) / (nextTransaction === "Rent" ? 1 : 10000000)) : "");
    setMaxPrice(params.get("maxPrice") ? String(Number(params.get("maxPrice")) / (nextTransaction === "Rent" ? 1 : 10000000)) : "");
  }, [params]);

  const filteredProperties = useMemo(() => {
    const query = search.trim().toLowerCase();
    const results = properties.filter((property) => {
      const matchesSearch = !query || `${property.title} ${property.location}`.toLowerCase().includes(query);
      const matchesType = type === "All" || property.type === type;
      const propertyTransaction = property.listingType || property.transactionType || "Buy";
      const matchesTransaction = transaction === "All" || propertyTransaction === transaction;
      const price = propertyTransaction === "Rent" ? Number(property.monthlyRent || property.amount) : Number(property.amount);
      const priceScale = transaction === "Rent" ? 1 : 10000000;
      const usePriceFilter = transaction !== "All";
      const matchesMin = !usePriceFilter || !minPrice || price >= Number(minPrice) * priceScale;
      const matchesMax = !usePriceFilter || !maxPrice || price <= Number(maxPrice) * priceScale;
      const matchesBedrooms = bedrooms === "any" || property.beds >= Number(bedrooms);
      const matchesBathrooms = bathrooms === "any" || property.baths >= Number(bathrooms);
      const matchesAvailability = availability === "any" || (property.status || "Available") === availability;
      return matchesSearch && matchesType && matchesTransaction && matchesMin && matchesMax && matchesBedrooms && matchesBathrooms && matchesAvailability;
    });

    const sortPrice = (property) => (property.listingType || property.transactionType) === "Rent"
      ? Number(property.monthlyRent || property.amount)
      : Number(property.amount);
    if (sort === "low") results.sort((left, right) => sortPrice(left) - sortPrice(right));
    if (sort === "high") results.sort((left, right) => sortPrice(right) - sortPrice(left));
    if (sort === "newest") results.sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));
    if (sort === "featured") results.sort((left, right) => Number(right.tag === "Featured") - Number(left.tag === "Featured"));
    return results;
  }, [properties, search, type, transaction, minPrice, maxPrice, bedrooms, bathrooms, availability, sort]);
  const shortlistedCount = properties.filter((property) => favorites.includes(property.id)).length;
  const visibleProperties = useMemo(
    () => showShortlistOnly
      ? filteredProperties.filter((property) => favorites.includes(property.id))
      : filteredProperties,
    [favorites, filteredProperties, showShortlistOnly]
  );

  function clearFilters() {
    setSearch("");
    setType("All");
    setTransaction("Buy");
    setMinPrice("");
    setMaxPrice("");
    setBedrooms("any");
    setBathrooms("any");
    setAvailability("any");
    setSort("featured");
    setSearchParams({});
  }

  const hasFilters = search || type !== "All" || transaction !== "Buy" || minPrice || maxPrice || bedrooms !== "any" || bathrooms !== "any" || availability !== "any";

  function changeTransaction(value) {
    setTransaction(value);
    setMinPrice("");
    setMaxPrice("");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("transaction", value);
      next.delete("minPrice");
      next.delete("maxPrice");
      return next;
    });
  }

  function handleCompare(id) {
    const result = toggleCompare(id);
    setCompareMessage(result.message);
    window.setTimeout(() => setCompareMessage(""), 3000);
  }

  return (
    <main className="page-main">
      <section className="page-hero page-hero-properties">
        <div className="content-width page-hero-inner">
          <span className="eyebrow"><MapPin size={15} /> YOUR SEARCH STARTS HERE</span>
          <h1>Search, shortlist, <span>and explore.</span></h1>
          <p>One search filters your homes and map. Save favorites to build your shortlist.</p>
        </div>
      </section>

      <nav className="content-width property-workspace-links" aria-label="Jump to property sections">
        <a href="#listing-search"><Search size={15} /> Search homes</a>
        <a href="#shortlist-toggle"><Heart size={15} /> Shortlist</a>
        <a href="#property-map"><MapPin size={15} /> Map</a>
        <a href="#investment-planner"><Scale size={15} /> ROI calculator</a>
      </nav>

      <section id="listing-search" className="content-width properties-content">
        <div className="filter-panel">
          <div className="filter-panel-heading"><span><SlidersHorizontal size={17} /> Refine your search</span>
            {hasFilters && <button className="clear-filters" type="button" onClick={clearFilters}><X size={15} /> Clear all</button>}
          </div>
          <div className="filter-controls">
            <label className="filter-search control-with-icon"><Search aria-hidden="true" />
              <span className="visually-hidden">Search property or location</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a property or location" />
            </label>
            <label className="filter-control"><span>Property type</span>
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="All">Any type</option><option>House</option><option>Villa</option><option>Apartment</option><option>Commercial</option>
              </select>
            </label>
            <label className="filter-control"><span>Buy or rent</span>
              <select value={transaction} onChange={(event) => changeTransaction(event.target.value)}>
                <option value="Buy">Buy</option><option value="Rent">Rent</option><option value="All">Buy & rent</option>
              </select>
            </label>
            <fieldset className="price-filter"><legend>Budget <span>({transaction === "Rent" ? "PKR / month" : "Crore PKR"})</span></legend>
              <label><span className="visually-hidden">Minimum budget</span><input type="number" min="0" step={transaction === "Rent" ? "10000" : "0.1"} value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder={transaction === "All" ? "Select buy or rent" : "Min"} disabled={transaction === "All"} /></label>
              <span aria-hidden="true">—</span>
              <label><span className="visually-hidden">Maximum budget</span><input type="number" min="0" step={transaction === "Rent" ? "10000" : "0.1"} value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder={transaction === "All" ? "Select buy or rent" : "Max"} disabled={transaction === "All"} /></label>
            </fieldset>
            <label className="filter-control"><span>Bedrooms</span>
              <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)}>
                <option value="any">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option><option value="5">5+</option>
              </select>
            </label>
            <label className="filter-control"><span>Bathrooms</span>
              <select value={bathrooms} onChange={(event) => setBathrooms(event.target.value)}>
                <option value="any">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option>
              </select>
            </label>
            <label className="filter-control"><span>Availability</span>
              <select value={availability} onChange={(event) => setAvailability(event.target.value)}>
                <option value="any">Any status</option><option value="Available">Available</option><option value="Under offer">Under offer</option><option value="Sold">Sold</option>
              </select>
            </label>
          </div>
        </div>

        <div className="shortlist-toggle" id="shortlist-toggle">
          <div>
            <h2>{showShortlistOnly ? "Your shortlist" : "Shortlist"}</h2>
            <p>{showShortlistOnly ? "Showing only homes you have saved." : "Save homes with the heart button, then view them together here."}</p>
          </div>
          <button
            type="button"
            className={showShortlistOnly ? "selected" : ""}
            aria-pressed={showShortlistOnly}
            onClick={() => setShowShortlistOnly((current) => !current)}
          >
            <Heart size={15} /> {showShortlistOnly ? "Show all homes" : `Show shortlist (${shortlistedCount})`}
          </button>
        </div>

        <div className="listing-toolbar">
          <div><h2>{visibleProperties.length} <span>{showShortlistOnly ? "shortlisted" : "homes"} to explore</span></h2>
            <p>{showShortlistOnly ? "Your saved homes matching the current search." : "All homes matching your search."}</p></div>
          <div className="listing-actions">
            <label className="sort-control"><ArrowDownWideNarrow size={16} aria-hidden="true" />
              <span className="visually-hidden">Sort listings</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="featured">Featured first</option><option value="newest">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
              </select>
            </label>
            <div className="view-toggle" aria-label="Listing layout">
              <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} className={view === "grid" ? "selected" : ""} onClick={() => setView("grid")}><Grid2X2 size={17} /></button>
              <button type="button" aria-label="List view" aria-pressed={view === "list"} className={view === "list" ? "selected" : ""} onClick={() => setView("list")}><List size={18} /></button>
            </div>
            <Link to="/dashboard/compare" className="compare-toolbar-link"><Scale size={15} /> Compare <span>{compareIds.length}</span></Link>
          </div>
        </div>
        {compareMessage && <p className="inline-notice" role="status">{compareMessage}</p>}

        {visibleProperties.length ? (
          <div className={`property-grid ${view === "list" ? "property-list" : ""}`}>
            {visibleProperties.map((property) => (
              <PropertyCard key={property.id} property={property} favorite={favorites.includes(property.id)} onToggleFavorite={toggleFavorite} compared={compareIds.includes(property.id)} onToggleCompare={handleCompare} view={view} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Search size={25} /></span>
            <h2>{showShortlistOnly ? "No saved homes match this search." : "No places match those filters yet."}</h2>
            <p>{showShortlistOnly ? "Save a home with its heart button or show all homes to continue browsing." : "Try a nearby area or widen your price range to see more homes."}</p>
            {showShortlistOnly
              ? <button type="button" className="button button-primary" onClick={() => setShowShortlistOnly(false)}>Show all homes <ArrowUpDown size={16} /></button>
              : <button type="button" className="button button-primary" onClick={clearFilters}>Clear filters <ArrowUpDown size={16} /></button>}
          </div>
        )}
      </section>
      <PropertyMap id="property-map" properties={visibleProperties} />
      <PropertyTools />
    </main>
  );
}
