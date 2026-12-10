import { useEffect } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";
import About from "./pages/About.jsx";
import Auctions from "./pages/Auctions.jsx";
import Contact from "./pages/Contact.jsx";
import CoLiving from "./pages/CoLiving.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ExchangeMarketplace from "./pages/ExchangeMarketplace.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import MovingPlanner from "./pages/MovingPlanner.jsx";
import Properties from "./pages/Properties.jsx";
import PropertyDetails from "./pages/PropertyDetails.jsx";
import Signup from "./pages/Signup.jsx";
import { useAuth } from "./contexts/AuthContext.jsx";
import { useEstate } from "./contexts/EstateContext.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior });
  }, [pathname]);

  return null;
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <main className="content-width section-block"><p role="status">Checking your account…</p></main>;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <main className="content-width section-block"><p role="status">Checking your account…</p></main>;
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

function NotFound() {
  return (
    <main className="content-width section-block">
      <div className="empty-state"><span className="eyebrow">404 · NOT FOUND</span><h1>This page took a wrong turn.</h1>
        <p>Let’s get you back to somewhere familiar.</p><Link className="button button-primary" to="/">Back to EstateHub</Link></div>
    </main>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const estate = useEstate();
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isDashboard = pathname.startsWith("/dashboard");
  const showSiteChrome = !isAuthPage && !isDashboard;

  return (
    <>
      <ScrollToTop />
      {estate.storageError && <div className="global-storage-error" role="alert">{estate.storageError}</div>}
      {showSiteChrome && <Navbar />}
      <Routes>
        <Route path="/" element={<Home favorites={estate.favorites} onToggleFavorite={estate.toggleFavorite} />} />
        <Route path="/properties" element={<Properties favorites={estate.favorites} onToggleFavorite={estate.toggleFavorite} />} />
        <Route path="/exchange" element={<ExchangeMarketplace />} />
        <Route path="/coliving" element={<CoLiving />} />
        <Route path="/auctions" element={<Auctions />} />
        <Route path="/tools" element={<Navigate to="/properties#investment-planner" replace />} />
        <Route path="/property/:id" element={<PropertyDetails favorites={estate.favorites} onToggleFavorite={estate.toggleFavorite} />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/moving-planner" element={<MovingPlanner />} />
          <Route path="/dashboard/*" element={<Dashboard />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showSiteChrome && <Footer />}
    </>
  );
}
