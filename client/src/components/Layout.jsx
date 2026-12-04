import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import LoadingScreen from "./LoadingScreen.jsx";
import CursorEffects, { ScrollProgress } from "./CursorEffects.jsx";
import { MediaModalProvider } from "./MediaModal.jsx";
import Icon from "./Icon.jsx";

/*
 * Scrolls to "#section" links (also after the section's data finishes loading),
 * and to the top when the page changes.
 */
function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }
    const id = decodeURIComponent(hash.slice(1));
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
  }, [pathname, hash]);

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
