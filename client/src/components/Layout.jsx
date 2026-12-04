import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import LoadingScreen from "./LoadingScreen.jsx";
import CursorEffects, { ScrollProgress } from "./CursorEffects.jsx";
import { MediaModalProvider } from "./MediaModal.jsx";
import Icon from "./Icon.jsx";
import { sectionRoutes } from "../data/siteData.js";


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
    const id = hash ? decodeURIComponent(hash.slice(1)) : sectionRoutes[pathname.replace(/\/+$/, "")];
    if (!id) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }
    let tries = 0;
    let timer;
    let settleTimer;
    let observer;
    const USER_INPUT = ["wheel", "touchstart", "keydown", "mousedown"];

    // Projects and education load from the API after the scroll starts and push the lower sections down.
    // Keep the section in view while the page above it grows, until the visitor scrolls or 3 seconds pass.
    const stopSettling = () => {
      observer?.disconnect();
      clearTimeout(settleTimer);
      USER_INPUT.forEach((type) => window.removeEventListener(type, stopSettling));
    };

    const attempt = () => {
      const target = document.getElementById(id);
      if (!target) {
        if (tries++ < 40) timer = setTimeout(attempt, 50);
        return;
      }
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      let height = document.body.offsetHeight;
      observer = new ResizeObserver(() => {
        // Only when the page height really changed (the first callback fires right away)
        if (document.body.offsetHeight === height) return;
        height = document.body.offsetHeight;
        target.scrollIntoView({ behavior: "instant", block: "start" });
      });
      observer.observe(document.body);
      USER_INPUT.forEach((type) => window.addEventListener(type, stopSettling, { passive: true }));
      settleTimer = setTimeout(stopSettling, 3000);
    };
    attempt();
    return () => {
      clearTimeout(timer);
      stopSettling();
    };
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
