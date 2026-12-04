import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import LoadingScreen from "./LoadingScreen.jsx";
import CursorEffects, { ScrollProgress } from "./CursorEffects.jsx";
import { MediaModalProvider } from "./MediaModal.jsx";
import Icon from "./Icon.jsx";

/* Clean addresses that open a home-page section, e.g. /games -> Featured Worlds */
const SECTION_ROUTES = { "/games": "games" };

/*
 * Scrolls to "#section" links and section routes (also after the section's data finishes loading),
 * and to the top when the page changes.
 */
function ScrollManager() {
  const { pathname, search, hash, key } = useLocation();
  const navigate = useNavigate();

  // GitHub Pages opens folders as /games/ - show the address without the trailing slash
  useEffect(() => {
    if (pathname.length > 1 && pathname.endsWith("/")) {
      navigate(`${pathname.replace(/\/+$/, "")}${search}${hash}`, { replace: true });
    }
  }, [pathname, search, hash, navigate]);

  useEffect(() => {
    const sectionId = hash ? decodeURIComponent(hash.slice(1)) : SECTION_ROUTES[pathname.replace(/\/+$/, "")];
    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }
    const id = sectionId;
    let tries = 0;
    let timer;
    const attempt = () => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (tries++ < 40) {
        timer = setTimeout(attempt, 50);
      }
    };
    attempt();
    return () => clearTimeout(timer);
    // key: clicking the same section link again scrolls there again
  }, [pathname, hash, key]);

  return null;
}

export function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <Link to="/" className="logo">
          <span className="logo-mark">J</span>JGR<span className="logo-sub">STUDIOS</span>
        </Link>
        <p>© 2026 JGR Studios. Independent game studio crafting atmospheric horror worlds.</p>
        <button
          type="button"
          className="back-top"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <Icon name="up" />
        </button>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <MediaModalProvider>
      <LoadingScreen />
      <ScrollProgress />
      <CursorEffects />
      <div className="noise" aria-hidden="true" />
      <ScrollManager />
      <Navbar />
      <Outlet />
      <Footer />
    </MediaModalProvider>
  );
}
