import { ArrowRight, Compass, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import Reveal from "../components/Reveal.jsx";
import AnimatedCount from "../components/AnimatedCount.jsx";
import { properties } from "../data/properties.js";

const principles = [
  { title: "Clarity before everything", copy: "Useful property details help people compare homes with confidence.", icon: ShieldCheck },
  { title: "Local insight matters", copy: "Every neighbourhood has a story. A good search begins by listening.", icon: Compass },
  { title: "People make it personal", copy: "A thoughtful property experience should feel human at every step.", icon: HeartHandshake }
];

export default function About() {
  const cityCount = new Set(properties.map((property) => property.location.split(",").at(-1).trim())).size;

  return (
    <main className="page-main">
      <section className="page-hero about-hero"><div className="content-width page-hero-inner">
        <span className="eyebrow"><Sparkles size={15} /> A LITTLE ABOUT US</span>
        <h1>Better moves begin with <span>a little clarity.</span></h1>
        <p>EstateHub is a more considered way to discover homes, explore property details and find your next place.</p>
      </div></section>

      <Reveal><section className="section-block content-width about-story">
        <div className="about-photo"><ImageWithFallback src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85" alt="Elegant contemporary home with natural light" loading="lazy" />
          <div className="about-photo-label">A place for your next chapter</div></div>
        <div className="about-story-copy"><span className="eyebrow">OUR POINT OF VIEW</span><h2>Home is more than <span>an address.</span></h2>
          <p>Choosing where to live or work is one of life's meaningful decisions. EstateHub brings the details together in one welcoming place, so exploring what comes next can feel a little less overwhelming.</p>
          <p>Our current website is a frontend preview built around sample property listings. It shows the kind of clear, human experience we want the platform to offer.</p>
          <Link to="/properties" className="button button-primary">Explore the collection <ArrowRight size={17} /></Link>
        </div>
      </section></Reveal>

      <Reveal><section className="content-width about-stats" aria-label="EstateHub sample collection statistics">
        <div><strong><AnimatedCount value={properties.length} digits={2} /></strong><span>sample listings</span></div>
        <div><strong><AnimatedCount value={cityCount} digits={2} /></strong><span>featured cities</span></div>
        <div><strong><AnimatedCount value={4} digits={2} /></strong><span>property categories</span></div>
      </section></Reveal>

      <Reveal><section className="principles-section"><div className="content-width">
        <div className="center-heading"><span className="eyebrow">WHAT GUIDES US</span><h2>A better property experience, <span>by design.</span></h2><p>Our mission and vision shape every part of the EstateHub experience.</p></div>
        <div className="mission-grid"><article className="mission-card"><span>OUR MISSION</span><h3>Make the search feel simpler.</h3><p>Bring useful property information and helpful next steps together, so people can explore possibilities with confidence.</p></article>
          <article className="mission-card mission-card-dark"><span>OUR VISION</span><h3>A more thoughtful way to find your place.</h3><p>Build a trusted property platform where clear information and human support belong side by side.</p></article></div>
      </div></section></Reveal>

      <Reveal><section className="section-block content-width principles-section">
        <div className="section-heading"><div><span className="eyebrow">THE ESTATEHUB PROMISE</span><h2>Made around <span>what matters.</span></h2></div></div>
        <div className="principle-grid">{principles.map(({ title, copy, icon: Icon }, index) => <article key={title} className="principle-card">
          <span className="principle-number">0{index + 1}</span><Icon /><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </section></Reveal>

      <Reveal><section className="content-width about-note"><span className="about-note-icon"><HeartHandshake /></span><div><span className="eyebrow">A NOTE ABOUT THIS PREVIEW</span><h2>Built to grow with your next move.</h2><p>Listings, team profiles and platform statistics on this site are sample content. Backend services and live property data can be connected when they are ready.</p></div></section></Reveal>
    </main>
  );
}
