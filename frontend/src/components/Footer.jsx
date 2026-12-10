import { ArrowUpRight, Building2, Camera, Mail, MapPin, Phone, Share2, BriefcaseBusiness } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="content-width footer-main">
        <div className="footer-brand-column">
          <Link to="/" className="brand footer-brand"><span className="brand-icon"><Building2 /></span><span>Estate<span>Hub</span></span><i>.</i></Link>
          <p>Find a place to belong. Thoughtful homes and a clearer way to find your next chapter.</p>
          <div className="socials" aria-label="Social media">
            <a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noreferrer"><Share2 /></a>
            <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noreferrer"><Camera /></a>
            <a href="https://linkedin.com" aria-label="LinkedIn" target="_blank" rel="noreferrer"><BriefcaseBusiness /></a>
          </div>
        </div>
        <div className="footer-column"><h2>Explore</h2><Link to="/properties">All properties</Link><Link to="/properties?type=House">Family homes</Link><Link to="/properties?type=Apartment">Apartments</Link><Link to="/properties?type=Commercial">Commercial</Link></div>
        <div className="footer-column"><h2>EstateHub</h2><Link to="/about">Our story</Link><Link to="/contact">Contact us</Link><Link to="/dashboard">Dashboard preview</Link><Link to="/signup">Create an account</Link></div>
        <div className="footer-column footer-contact"><h2>Say hello</h2><a href="mailto:info@estatehub.com"><Mail /> info@estatehub.com</a><a href="tel:+923001234567"><Phone /> +92 300 1234567</a><span><MapPin /> Karachi, Pakistan</span><small>Sample contact details for this preview.</small></div>
      </div>
      <div className="content-width footer-bottom"><span>© {new Date().getFullYear()} EstateHub. All rights reserved.</span><span>Sample content · Frontend preview</span><Link to="/about">Made for your next move <ArrowUpRight size={14} /></Link></div>
    </footer>
  );
}
