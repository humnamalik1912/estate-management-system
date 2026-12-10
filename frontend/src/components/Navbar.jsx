import { useState } from "react";
import { ArrowUpRight, Building2, Heart, Menu, Truck, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";

const links = [
  { name: "Home", path: "/" },
  { name: "Properties", path: "/properties" },
  { name: "Property Exchange", path: "/exchange" },
  { name: "Co-Living", path: "/coliving" },
  { name: "Auctions", path: "/auctions" },
  { name: "Moving Planner", path: "/moving-planner", icon: Truck },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" }
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { favorites } = useEstate();

  return (
    <header className="navbar">
      <Link to="/" className="brand" aria-label="EstateHub home">
        <span className="brand-icon"><Building2 aria-hidden="true" /></span>
        <span>Estate<span>Hub</span></span><i>.</i>
      </Link>
      <button className="mobile-menu" type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen((value) => !value)}>
        {open ? <X /> : <Menu />}
      </button>
      <nav id="primary-navigation" className={`nav-links ${open ? "show" : ""}`} aria-label="Main navigation">
        {links.filter((link) => link.path !== "/moving-planner" || ["customer", "agent"].includes(user?.role)).map((link) => <NavLink key={link.path} to={link.path} end={link.path === "/"} onClick={() => setOpen(false)}>{link.icon && <link.icon size={14} />} {link.name}</NavLink>)}
      </nav>
      <div className="nav-actions">
        {user ? (
          <>
            <Link to="/dashboard/favorites" className="nav-favorites-link" aria-label={`My favorites, ${favorites.length} saved`}>
              <Heart size={16} /> <span>Saved</span>{favorites.length > 0 && <span className="nav-favorite-count">{favorites.length}</span>}
            </Link>
            <Link to="/dashboard" className="button button-primary nav-button">My dashboard <ArrowUpRight size={15} /></Link>
          </>
        ) : (
          <>
            <Link to="/login" className="login-link">Log in</Link>
            <Link to="/signup" className="button button-primary nav-button">Get started <ArrowUpRight size={15} /></Link>
          </>
        )}
      </div>
    </header>
  );
}
