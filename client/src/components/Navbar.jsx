import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Icon from "./Icon.jsx";
import { sectionRoutes } from "../data/siteData.js";

/* Avatar button with a small dropdown: who is signed in, their role, admin link, sign out. */
function AccountMenu({ user, isAdmin, onLogout }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const location = useLocation();
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`account${open ? " open" : ""}`} ref={boxRef}>
      <button
        type="button"
        className="account-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`avatar role-${user.role}`}>{initials}</span>
        <span className="account-name">{user.name.split(" ")[0]}</span>
        <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div className="account-menu" role="menu">
        <div className="account-head">
          <span className={`avatar lg role-${user.role}`}>{initials}</span>
          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
        </div>
        <p className="account-role">
          <span className={`nav-role role-${user.role}`}>{user.role}</span>
          {isAdmin ? "Full content access" : "View-only access"}
        </p>
        <Link to="/profile" className="account-item" role="menuitem">
          <Icon name="user" /> My profile
        </Link>
        <Link to="/leaderboard" className="account-item" role="menuitem">
          <Icon name="trophy" /> Leaderboards
        </Link>
        {isAdmin && (
          <Link to="/admin" className="account-item" role="menuitem">
            <Icon name="grid" /> Command Center
          </Link>
        )}
        <button type="button" className="account-item danger" role="menuitem" onClick={onLogout}>
          <Icon name="logout" /> Sign out
        </button>
      </div>
    </div>
  );
}

/*
 * Main navigation. Home-page links use clean section addresses (/skills, /games ...)
 * that open the single-page layout at that section. The pill indicator slides
 * behind the active link, and the menu changes with the auth state:
 *   guest -> Sign In (Sign Up is linked from there)
 *   user  -> account menu (name, role, sign out)
 *   admin -> Admin link + account menu with Command Center
 */
const LINKS = [
  { id: "home", label: "Home", to: "/" },
  { id: "skills", label: "Design Core", to: "/skills" },
  { id: "games", label: "Featured Worlds", to: "/games", route: "/projects" },
  { id: "assets", label: "3D Assets", to: "/assets", route: "/assets" },
  { id: "play", label: "Play Online", to: "/play", route: "/play" },
  { id: "upcoming", label: "Upcoming", to: "/upcoming" },
  { id: "education", label: "Education", to: "/education" },
  { id: "contact", label: "Contact", to: "/contact", cta: true },
];

const HOME_SECTIONS = ["home", "skills", "games", "play", "upcoming", "education", "contact"];

export default function Navbar() {
  const { user, isSignedIn, isAdmin, signout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sectionId, setSectionId] = useState("home");
  const listRef = useRef(null);
  const indicatorRef = useRef(null);
  const linkRefs = useRef({});

  const onHome = location.pathname === "/" || location.pathname in sectionRoutes;

  // Which nav item is active: the visible section on the home page, otherwise the route
  let activeId = null;
  if (onHome) activeId = sectionId;
  else {
    const match = LINKS.find((l) => l.route && location.pathname.startsWith(l.route));
    if (match) activeId = match.id;
    else if (location.pathname.startsWith("/leaderboard")) activeId = "play";
    else if (location.pathname.startsWith("/admin")) activeId = "admin";
    else if (location.pathname === "/signin") activeId = "signin";
    else if (location.pathname === "/signup") activeId = "signup";
  }

  // Scroll: nav background + scroll-spy for home sections
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      if (!onHome) return;
      let current = "home";
      for (const id of HOME_SECTIONS) {
        const section = document.getElementById(id);
        if (section && window.scrollY >= section.offsetTop - 200) current = id;
      }
      setSectionId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onHome]);

  // Slide the pill behind a link (hidden for the Contact call-to-action)
  const moveIndicator = useCallback((id) => {
    const indicator = indicatorRef.current;
    const link = id ? linkRefs.current[id] : null;
    if (!indicator) return;
    if (!link || link.classList.contains("nav-cta")) {
      indicator.style.opacity = "0";
      return;
    }
    indicator.style.opacity = "1";
    indicator.style.width = `${link.offsetWidth}px`;
    indicator.style.transform = `translateX(${link.offsetLeft}px)`;
  }, []);

  useLayoutEffect(() => {
    moveIndicator(activeId);
  }, [activeId, moveIndicator, user]);

  useEffect(() => {
    const onResize = () => moveIndicator(activeId);
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeId, moveIndicator]);

  // Mobile menu: lock page scroll while open, close on navigation
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash]);

  async function handleLogout() {
    setMenuOpen(false);
    await signout();
    navigate("/");
  }

  const linkProps = (id, extraClass = "") => ({
    ref: (el) => {
      linkRefs.current[id] = el;
    },
    className: `${extraClass}${activeId === id ? " active" : ""}`.trim() || undefined,
    "aria-current": activeId === id ? "page" : undefined,
    onMouseEnter: () => moveIndicator(id),
  });

  return (
    <nav id="nav" className={`${scrolled ? "scrolled" : ""}${menuOpen ? " menu-open" : ""}`.trim()}>
      <Link to="/" className="logo">
        <span className="logo-mark">J</span>
        JGR<span className="logo-sub">STUDIOS</span>
      </Link>

      <button
        className={`nav-toggle${menuOpen ? " open" : ""}`}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="nav-links"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>

      <ul
        className={`nav-links${menuOpen ? " open" : ""}`}
        id="nav-links"
        ref={listRef}
        onMouseLeave={() => moveIndicator(activeId)}
      >
        <span className="nav-indicator" ref={indicatorRef} aria-hidden="true" />
        {LINKS.filter((l) => !l.cta).map((link) => (
          <li key={link.id}>
            <Link to={link.to} {...linkProps(link.id)}>
              {link.label}
            </Link>
          </li>
        ))}

        {isAdmin && (
          <li>
            <Link to="/admin" {...linkProps("admin", "nav-admin")}>
              Admin
            </Link>
          </li>
        )}

        <li className="nav-auth-start">
          {isSignedIn ? (
            <AccountMenu user={user} isAdmin={isAdmin} onLogout={handleLogout} />
          ) : (
            <Link to="/signin" {...linkProps("signin", "nav-signin")}>
              <Icon name="user" />
              Sign In
            </Link>
          )}
        </li>

        <li>
          <Link to="/contact" {...linkProps("contact", "nav-cta")}>
            Contact
          </Link>
        </li>
      </ul>
    </nav>
  );
}
