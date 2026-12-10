import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Headphones,
  House,
  KeyRound,
  MapPin,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PropertyCard from "../components/PropertyCard.jsx";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import Reveal from "../components/Reveal.jsx";
import AnimatedCount from "../components/AnimatedCount.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";

const categories = [
  { title: "Apartments", type: "Apartment", count: "City living", icon: Building2, tone: "blue" },
  { title: "Family homes", type: "House", count: "Room to grow", icon: House, tone: "green" },
  { title: "Villas", type: "Villa", count: "A little more space", icon: KeyRound, tone: "orange" },
  { title: "Commercial", type: "Commercial", count: "Spaces to work", icon: Compass, tone: "yellow" }
];

const steps = [
  { number: "01", title: "Tell us what you need", copy: "Choose a location, property type and budget that feel right.", icon: Search },
  { number: "02", title: "Explore your shortlist", copy: "Compare the details and imagine life in each space.", icon: Building2 },
  { number: "03", title: "Meet your next place", copy: "Reach out to arrange a visit and take the next step.", icon: KeyRound }
];

const sampleReviews = [
  { quote: "The search felt refreshingly simple. I found a shortlist that matched the areas and home styles I had in mind.", name: "A happy home seeker", role: "Sample client story" },
  { quote: "The property details made it much easier to compare options before arranging a visit with the team.", name: "A growing family", role: "Sample client story" },
  { quote: "A clean, thoughtful way to explore the local market and keep the important details together.", name: "A local buyer", role: "Sample client story" }
];

const specialists = [
  { initials: "AK", name: "Karachi specialist", area: "Karachi · Residential", color: "agent-blue" },
  { initials: "LM", name: "Lahore specialist", area: "Lahore · Family homes", color: "agent-green" },
  { initials: "IR", name: "Islamabad specialist", area: "Islamabad · Commercial", color: "agent-orange" }
];

export default function Home() {
  const { properties, favorites, compareIds, toggleFavorite, toggleCompare } = useEstate();
  const navigate = useNavigate();
  const heroSlides = properties.slice(0, 6);
  const [location, setLocation] = useState("");
  const [type, setType] = useState("All");
  const [priceRange, setPriceRange] = useState("any");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [slideshowPaused, setSlideshowPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [slideshowHovered, setSlideshowHovered] = useState(false);
  const [slideshowFocused, setSlideshowFocused] = useState(false);

  useEffect(() => {
    if (heroSlides.length < 2 || slideshowPaused || slideshowHovered || slideshowFocused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, slideshowPaused, slideshowHovered, slideshowFocused]);

  function searchProperties(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (type !== "All") params.set("type", type);
    if (priceRange !== "any") {
      const [minPrice, maxPrice] = priceRange.split("-");
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
    }
    navigate(`/properties${params.size ? `?${params.toString()}` : ""}`);
  }

  const cities = new Set(properties.map((property) => property.location.split(",").at(-1).trim()));
  const activeSlide = heroSlides[activeSlideIndex] || heroSlides[0];

  function changeHeroSlide(direction) {
    setActiveSlideIndex((current) => (current + direction + heroSlides.length) % heroSlides.length);
  }

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={15} /> A BETTER WAY TO FIND HOME</span>
          <h1>Find a place to <span>belong.</span></h1>
          <p>Thoughtful homes, trusted details, and a smoother way to find your next chapter.</p>
          <div className="hero-actions">
            <Link to="/properties" className="button button-primary">Explore homes <ArrowRight size={18} /></Link>
            <Link to="/about" className="button button-quiet">Our approach <ArrowUpRight size={17} /></Link>
          </div>
          <div className="hero-proof">
            <div className="proof-stars" aria-label="5 out of 5 stars"><Star /><Star /><Star /><Star /><Star /></div>
            <span>Clear listings. More confident decisions.</span>
          </div>
        </div>
        <div
          className="hero-photo-wrap"
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured homes slideshow"
          onMouseEnter={() => setSlideshowHovered(true)}
          onMouseLeave={() => setSlideshowHovered(false)}
          onFocusCapture={() => setSlideshowFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSlideshowFocused(false);
          }}
        >
          <ImageWithFallback
            key={activeSlide.id}
            className="hero-photo hero-photo-slide"
            src={activeSlide.image}
            alt={`${activeSlide.title}, ${activeSlide.location}`}
            fetchPriority={activeSlideIndex === 0 ? "high" : "auto"}
          />
          <div className={`hero-feature-badge ${activeSlide.verified ? "is-verified" : ""}`}>
            <span className="hero-feature-icon">
              {activeSlide.verified ? <ShieldCheck size={17} /> : <Sparkles size={17} />}
            </span>
            <span>
              <strong>{activeSlide.verified ? "Verified home" : "A place to explore"}</strong>
              <small>Discover the little details</small>
            </span>
          </div>
          <div className="hero-photo-note">
            <span className="note-icon"><House size={18} /></span>
            <div><strong>{activeSlide.title}</strong><span>{activeSlide.location}</span></div>
          </div>
          <div className="hero-carousel-controls">
            {heroSlides.map((slide, index) => (
              <button
                className={`hero-carousel-dot ${index === activeSlideIndex ? "active" : ""}`}
                key={slide.id}
                type="button"
                aria-label={`Show slide ${index + 1}: ${slide.title}`}
                aria-current={index === activeSlideIndex ? "true" : undefined}
                onClick={() => setActiveSlideIndex(index)}
              />
            ))}
            <button
              className="hero-carousel-toggle"
              type="button"
              aria-label={slideshowPaused ? "Play slideshow" : "Pause slideshow"}
              aria-pressed={slideshowPaused}
              onClick={() => setSlideshowPaused((paused) => !paused)}
            >
              {slideshowPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
          <button className="hero-carousel-arrow hero-carousel-previous" type="button" aria-label="Previous featured home" onClick={() => changeHeroSlide(-1)}><ChevronLeft size={21} /></button>
          <button className="hero-carousel-arrow hero-carousel-next" type="button" aria-label="Next featured home" onClick={() => changeHeroSlide(1)}><ChevronRight size={21} /></button>
          <span className="hero-photo-index">{String(activeSlideIndex + 1).padStart(2, "0")} <span>/</span> {String(heroSlides.length).padStart(2, "0")}</span>
        </div>
        <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
        <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
      </section>

      <section className="search-dock" aria-label="Search available properties">
        <form className="search-box" onSubmit={searchProperties}>
          <label className="search-field">
            <MapPin aria-hidden="true" />
            <span><span className="field-label">Where to?</span>
              <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City, neighbourhood" />
            </span>
          </label>
          <label className="search-field">
            <Building2 aria-hidden="true" />
            <span><span className="field-label">Property type</span>
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="All">Any property</option>
                <option value="House">House</option>
                <option value="Villa">Villa</option>
                <option value="Apartment">Apartment</option>
                <option value="Commercial">Commercial</option>
              </select>
            </span>
            <ChevronDown className="field-chevron" aria-hidden="true" />
          </label>
          <label className="search-field">
            <KeyRound aria-hidden="true" />
            <span><span className="field-label">Price range</span>
              <select value={priceRange} onChange={(event) => setPriceRange(event.target.value)}>
                <option value="any">Any price</option>
                <option value="0-20000000">Up to PKR 2 Crore</option>
                <option value="20000000-40000000">PKR 2–4 Crore</option>
                <option value="40000000-">PKR 4 Crore and up</option>
              </select>
            </span>
            <ChevronDown className="field-chevron" aria-hidden="true" />
          </label>
          <button type="submit" className="button button-primary search-submit"><Search size={18} /> Search homes</button>
        </form>
      </section>

      <section className="quick-stats content-width" aria-label="EstateHub at a glance">
        <div><strong><AnimatedCount value={properties.length} digits={2} /></strong><span>sample listings</span></div>
        <div><strong><AnimatedCount value={cities.size} digits={2} /></strong><span>featured cities</span></div>
        <div><strong><AnimatedCount value={categories.length} digits={2} /></strong><span>ways to explore</span></div>
        <p>EstateHub preview · sample property information</p>
      </section>

      <Reveal>
        <section className="section-block content-width featured-section">
          <div className="section-heading">
            <div><span className="eyebrow">A FEW PLACES TO BEGIN</span><h2>Homes worth a <span>closer look.</span></h2>
              <p>Explore a handpicked selection from our current sample listings.</p></div>
            <Link to="/properties" className="text-link">Browse all homes <ArrowRight size={17} /></Link>
          </div>
          <div className="property-grid">
            {properties.slice(0, 3).map((property) => (
              <PropertyCard key={property.id} property={property} favorite={favorites.includes(property.id)} onToggleFavorite={toggleFavorite} compared={compareIds.includes(property.id)} onToggleCompare={toggleCompare} />
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section-block content-width recently-added-section">
          <div className="section-heading">
            <div><span className="eyebrow">FRESH ON ESTATEHUB</span><h2>Recently added <span>places.</span></h2>
              <p>New listings added to the sample collection, including your own demo listings.</p></div>
            <Link to="/properties" className="text-link">Explore all places <ArrowRight size={17} /></Link>
          </div>
          <div className="property-grid">
            {properties.slice().sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0)).slice(0, 3).map((property) => (
              <PropertyCard key={property.id} property={property} favorite={favorites.includes(property.id)} onToggleFavorite={toggleFavorite} compared={compareIds.includes(property.id)} onToggleCompare={toggleCompare} />
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="category-section">
          <div className="content-width">
            <div className="section-heading">
              <div><span className="eyebrow">FIND YOUR KIND OF SPACE</span><h2>Explore by <span>property type.</span></h2>
                <p>From a city apartment to room for a growing business.</p></div>
              <Link to="/properties" className="text-link">See every listing <ArrowRight size={17} /></Link>
            </div>
            <div className="category-grid">
              {categories.map(({ title, type: propertyType, count, icon: Icon, tone }) => (
                <Link key={title} to={`/properties?type=${encodeURIComponent(propertyType)}`} className="category-card">
                  <span className={`category-icon ${tone}`}><Icon aria-hidden="true" /></span>
                  <span><strong>{title}</strong><small>{count}</small></span>
                  <ArrowUpRight className="category-arrow" size={18} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section-block content-width why-section">
          <div className="why-photo">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85"
              alt="Warm, light-filled living room"
              loading="lazy"
            />
            <div className="photo-caption"><span className="caption-dot" /> A little more room to breathe</div>
          </div>
          <div className="why-copy">
            <span className="eyebrow">THE ESTATEHUB DIFFERENCE</span>
            <h2>Good decisions start with <span>good details.</span></h2>
            <p className="section-intro">Finding a home is personal. We make the search feel clearer, more considered, and easier to navigate.</p>
            <div className="benefit-list">
              <div className="benefit"><span><ShieldCheck /></span><div><strong>Details you can explore</strong><p>Compare the essentials and get a feel for each listing.</p></div></div>
              <div className="benefit"><span><Compass /></span><div><strong>A search that feels focused</strong><p>Start with the places, spaces, and price points that matter to you.</p></div></div>
              <div className="benefit"><span><Headphones /></span><div><strong>People to help along the way</strong><p>Connect with the EstateHub team when you're ready to ask questions.</p></div></div>
            </div>
            <Link to="/about" className="button button-outline">Why EstateHub <ArrowRight size={17} /></Link>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="process-section">
          <div className="content-width">
            <div className="center-heading"><span className="eyebrow">THREE STEPS, A CLEARER SEARCH</span><h2>From looking to <span>belonging.</span></h2>
              <p>A simple place to start your property journey.</p></div>
            <div className="steps-grid">
              {steps.map(({ number, title, copy, icon: Icon }) => (
                <article className="step-card" key={number}><span className="step-number">{number}</span><Icon className="step-icon" aria-hidden="true" />
                  <h3>{title}</h3><p>{copy}</p></article>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section-block content-width testimonials-section">
          <div className="section-heading"><div><span className="eyebrow">A THOUGHTFUL EXPERIENCE</span><h2>What finding home <span>can feel like.</span></h2>
            <p>Illustrative client stories for this product preview.</p></div></div>
          <div className="testimonial-grid">
            {sampleReviews.map((review) => (
              <article className="testimonial-card" key={review.name}>
                <div className="testimonial-stars" aria-label="Sample five-star rating"><Star /><Star /><Star /><Star /><Star /></div>
                <blockquote>“{review.quote}”</blockquote>
                <div className="review-author"><span className="review-avatar">{review.name.slice(0, 1)}</span><span><strong>{review.name}</strong><small>{review.role}</small></span></div>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="agent-section">
          <div className="content-width">
            <div className="section-heading"><div><span className="eyebrow">LOCAL KNOWLEDGE, HUMAN HELP</span><h2>Meet your <span>property team.</span></h2>
              <p>Sample specialist profiles shown for the EstateHub preview.</p></div><Link to="/contact" className="text-link">Talk to our team <ArrowRight size={17} /></Link></div>
            <div className="agent-grid">
              {specialists.map((specialist) => (
                <article className="agent-card" key={specialist.name}>
                  <div className={`agent-avatar ${specialist.color}`}>{specialist.initials}</div>
                  <div><span className="agent-label">ESTATEHUB SPECIALIST</span><h3>{specialist.name}</h3><p>{specialist.area}</p></div>
                  <Link to="/contact" aria-label={`Contact ${specialist.name}`}><ArrowUpRight size={18} /></Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="content-width cta-section">
          <div className="cta-panel">
            <div className="cta-art" aria-hidden="true"><div className="cta-art-window" /><div className="cta-art-sun" /></div>
            <div className="cta-copy"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>Somewhere out there feels like <span>home.</span></h2>
              <p>Explore the sample collection and see where your search takes you.</p>
              <Link to="/properties" className="button button-yellow">Find your place <ArrowRight size={17} /></Link></div>
          </div>
        </section>
      </Reveal>
    </main>
  );
}
