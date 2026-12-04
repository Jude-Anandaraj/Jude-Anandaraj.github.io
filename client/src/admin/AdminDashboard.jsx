import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import Icon from "../components/Icon.jsx";
import { useToast } from "../components/Toast.jsx";
import ResourceManager, { ConfirmDialog, SearchBox } from "./ResourceManager.jsx";
import { contactResource, projectResource, qualificationResource } from "./resources.js";
import DownloadsConsole from "./DownloadsConsole.jsx";
import GamesConsole from "./GamesConsole.jsx";
import { timeAgo } from "./time.js";

const STATUSES = ["new", "read", "replied", "archived"];

/* Private contact-form messages: read, change status, delete (visitors create them) */
function InquiryManager({ onChanged }) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await api.inquiries.list());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(item, status, quiet = false) {
    try {
      await api.inquiries.update(item._id, { status });
      setItems((list) => list.map((i) => (i._id === item._id ? { ...i, status } : i)));
      if (!quiet) toast.success(`Marked as ${status}.`);
      onChanged?.();
    } catch (err) {
      toast.error(`Update failed: ${err.message}`);
    }
  }

  function view(item) {
    const opening = openId !== item._id;
    setOpenId(opening ? item._id : null);
    if (opening && item.status === "new") setStatus(item, "read", true);
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.inquiries.remove(toDelete._id);
      setItems((list) => list.filter((i) => i._id !== toDelete._id));
      toast.success("Message deleted.");
      onChanged?.();
    } catch (err) {
      toast.error(`Delete failed: ${err.message}`);
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  }

  const counts = useMemo(() => {
    const c = { all: items.length };
    for (const s of STATUSES) c[s] = items.filter((i) => i.status === s).length;
    return c;
  }, [items]);

  const shown = items.filter((i) => {
    if (filter !== "all" && i.status !== filter) return false;
    const q = query.trim().toLowerCase();
    return !q || `${i.firstName} ${i.lastName} ${i.emailAddress} ${i.message}`.toLowerCase().includes(q);
  });

  return (
    <section className="admin-panel" aria-labelledby="h-inquiries">
      <div className="admin-panel-head">
        <div>
          <p className="section-label">// Incoming transmissions</p>
          <h2 id="h-inquiries">
            Inquiries <span className="admin-count">{items.length}</span>
          </h2>
        </div>
        <div className="panel-tools">
          <SearchBox value={query} onChange={setQuery} placeholder="Search messages…" />
          <button type="button" className="btn secondary" onClick={load}>
            Refresh
          </button>
        </div>
      </div>

      <div className="chip-row" role="group" aria-label="Filter by status">
        {["all", ...STATUSES].map((s) => (
          <button key={s} type="button" className={`chip${filter === s ? " active" : ""}`} aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {s} <b>{counts[s] ?? 0}</b>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="skeleton-table" aria-label="Loading">
          <span />
          <span />
        </div>
      ) : error ? (
        <p className="data-state data-error">{error}</p>
      ) : shown.length === 0 ? (
        <div className="empty-panel">
          <Icon name="inbox" />
          <h3>{items.length ? "No messages match" : "Inbox is empty"}</h3>
          <p>Messages sent through the public contact form show up here. Only the admin can read them.</p>
        </div>
      ) : (
        <ul className="inquiry-list">
          {shown.map((item) => (
            <li key={item._id} className={`inquiry-item status-${item.status}${openId === item._id ? " open" : ""}`}>
              <div className="inquiry-row">
                <span className="avatar sm" aria-hidden="true">
                  {item.firstName[0]}
                  {item.lastName[0]}
                </span>
                <div className="inquiry-who">
                  <strong>
                    {item.firstName} {item.lastName}
                  </strong>
                  <span className="inquiry-snippet">{item.message}</span>
                </div>
                <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>
                  {timeAgo(item.createdAt)}
                </time>
                <span className={`admin-badge badge-${item.status}`}>{item.status}</span>
                <div className="inquiry-actions">
                  <button type="button" className="icon-btn" onClick={() => view(item)} aria-expanded={openId === item._id}>
                    <Icon name="eye" /> {openId === item._id ? "Hide" : "View"}
                  </button>
                  <label className="sr-only" htmlFor={`st-${item._id}`}>
                    Status
                  </label>
                  <select id={`st-${item._id}`} value={item.status} onChange={(e) => setStatus(item, e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="icon-btn danger" onClick={() => setToDelete(item)}>
                    <Icon name="trash" /> Delete
                  </button>
                </div>
              </div>
              {openId === item._id && (
                <div className="inquiry-detail">
                  <dl>
                    <div>
                      <dt>Email</dt>
                      <dd>
                        <a href={`mailto:${item.emailAddress}`}>{item.emailAddress}</a>
                      </dd>
                    </div>
                    {item.contactNumber && (
                      <div>
                        <dt>Phone</dt>
                        <dd>{item.contactNumber}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Received</dt>
                      <dd>{new Date(item.createdAt).toLocaleString()}</dd>
                    </div>
                  </dl>
                  <p className="inquiry-message">{item.message}</p>
                  <a className="btn secondary" href={`mailto:${item.emailAddress}?subject=Re: your message to JGR Studios`}>
                    <Icon name="mail" />
                    <span>Reply by email</span>
                  </a>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this message?"
        text={toDelete ? `The message from ${toDelete.firstName} ${toDelete.lastName} will be removed permanently.` : ""}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}

/* Overview: KPI cards, project pipeline, latest messages, quick actions */
function Overview({ stats, statsError, onRefresh, go }) {
  const [projects, setProjects] = useState([]);
  const [inquiries, setInquiries] = useState([]);

  useEffect(() => {
    api.projects.list().then(setProjects).catch(() => {});
    api.inquiries.list().then(setInquiries).catch(() => {});
  }, [stats]);

  const pipeline = [
    { key: "playable", label: "Playable", count: projects.filter((p) => p.status === "playable").length },
    { key: "in-development", label: "In development", count: projects.filter((p) => p.status === "in-development").length },
    { key: "upcoming", label: "In blockout", count: projects.filter((p) => p.status === "upcoming").length },
  ];
  const total = projects.length || 1;

  const kpis = [
    { id: "projects", icon: "cube", label: "Projects", value: stats?.projects, sub: `${stats?.upcoming ?? 0} in blockout` },
    { id: "games", icon: "play", label: "Game plays", value: stats?.plays, sub: "browser games, all time" },
    { id: "games", icon: "eye", label: "Playing now", value: stats?.playingNow, sub: "live in the last minute", hot: stats?.playingNow > 0 },
    { id: "education", icon: "book", label: "Qualifications", value: stats?.qualifications, sub: "education entries" },
    { id: "contacts", icon: "mail", label: "Contact channels", value: stats?.contacts, sub: "shown publicly" },
    { id: "inquiries", icon: "inbox", label: "Inquiries", value: stats?.inquiries, sub: `${stats?.newInquiries ?? 0} unread`, hot: stats?.newInquiries > 0 },
    { id: "downloads", icon: "download", label: "Downloads", value: stats?.downloads, sub: "by signed-in members" },
    { id: null, icon: "user", label: "Accounts", value: stats?.users, sub: "admin + users" },
  ];

  return (
    <div className="overview">
      {statsError && <p className="data-state data-error">{statsError}</p>}

      <div className="kpi-grid">
        {kpis.map((k) => (
          <button key={k.label} type="button" className={`kpi${k.hot ? " hot" : ""}`} onClick={() => k.id && go(k.id)} disabled={!k.id}>
            <span className="kpi-icon">
              <Icon name={k.icon} />
            </span>
            <span className="kpi-value">{stats ? k.value : <i className="shimmer" />}</span>
            <span className="kpi-label">{k.label}</span>
            <span className="kpi-sub">{k.sub}</span>
            {k.id && (
              <span className="kpi-go" aria-hidden="true">
                <Icon name="arrow" />
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="overview-grid">
        <section className="admin-panel">
          <div className="mini-head">
            <h3>Project pipeline</h3>
            <button type="button" className="link-btn" onClick={() => go("projects")}>
              Manage →
            </button>
          </div>
          <div className="pipeline-bar" role="img" aria-label={pipeline.map((p) => `${p.label} ${p.count}`).join(", ")}>
            {pipeline.map((p) => (p.count ? <span key={p.key} className={`seg seg-${p.key}`} style={{ flexGrow: p.count / total }} /> : null))}
          </div>
          <ul className="pipeline-legend">
            {pipeline.map((p) => (
              <li key={p.key}>
                <i className={`dot seg-${p.key}`} />
                {p.label}
                <b>{p.count}</b>
              </li>
            ))}
          </ul>
          <ul className="project-mini">
            {projects.slice(0, 4).map((p) => (
              <li key={p._id}>
                {p.thumbnail ? <img src={p.thumbnail} alt="" /> : <span className="thumb-ph" />}
                <div>
                  <strong>{p.title}</strong>
                  <small>{p.category}</small>
                </div>
                <span className={`admin-badge badge-${p.status}`}>{p.status === "upcoming" ? `${p.progress}%` : p.status}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="admin-panel">
          <div className="mini-head">
            <h3>Latest messages</h3>
            <button type="button" className="link-btn" onClick={() => go("inquiries")}>
              Open inbox →
            </button>
          </div>
          {inquiries.length === 0 ? (
            <p className="muted">No messages yet.</p>
          ) : (
            <ul className="activity">
              {inquiries.slice(0, 4).map((i) => (
                <li key={i._id}>
                  <span className="avatar sm" aria-hidden="true">
                    {i.firstName[0]}
                    {i.lastName[0]}
                  </span>
                  <div>
                    <strong>
                      {i.firstName} {i.lastName}
                      {i.status === "new" && <em className="new-dot">new</em>}
                    </strong>
                    <small>{i.message}</small>
                  </div>
                  <time>{timeAgo(i.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-panel">
          <div className="mini-head">
            <h3>Quick actions</h3>
            <button type="button" className="link-btn" onClick={onRefresh}>
              Refresh ↻
            </button>
          </div>
          <div className="quick-grid">
            <button type="button" className="quick" onClick={() => go("projects", true)}>
              <Icon name="cube" />
              New project
            </button>
            <button type="button" className="quick" onClick={() => go("education", true)}>
              <Icon name="book" />
              New qualification
            </button>
            <button type="button" className="quick" onClick={() => go("contacts", true)}>
              <Icon name="mail" />
              New contact
            </button>
            <Link to="/" className="quick">
              <Icon name="eye" />
              View site
            </Link>
          </div>
          <div className="access-note">
            <p>
              <span className="nav-role role-admin">admin</span> full create / read / update / delete
            </p>
            <p>
              <span className="nav-role role-user">user</span> view only — the API answers 403 to changes
            </p>
            <p>
              <span className="nav-role role-guest">guest</span> view + contact form — protected calls answer 401
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

const TABS = [
  { id: "overview", label: "Overview", icon: "grid" },
  { id: "projects", label: "Projects", icon: "cube" },
  { id: "games", label: "Games", icon: "play" },
  { id: "education", label: "Education", icon: "book" },
  { id: "contacts", label: "Contacts", icon: "mail" },
  { id: "inquiries", label: "Inquiries", icon: "inbox" },
  { id: "downloads", label: "Downloads", icon: "download" },
];

/** /admin - ADMIN COMMAND CENTER (admin role only, enforced by ProtectedRoute and the API) */
export default function AdminDashboard() {
  const { user, signout } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "overview";
  const autoNew = params.get("new") === "1";
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  const loadStats = useCallback(() => {
    api.admin
      .stats()
      .then((s) => {
        setStats(s);
        setStatsError("");
      })
      .catch((err) => setStatsError(err.message));
  }, []);

  useEffect(() => {
    document.title = "Command Center | JGR Studios";
    loadStats();
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, [loadStats]);

  const go = (id, create = false) => {
    setParams(id === "overview" ? {} : create ? { tab: id, new: "1" } : { tab: id });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const current = TABS.find((t) => t.id === tab);
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function logout() {
    await signout();
    navigate("/");
  }

  return (
    <main className="admin-page">
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="side-brand">
            <span className="logo-mark">J</span>
            <div>
              <strong>Command Center</strong>
              <small>JGR Studios admin</small>
            </div>
          </div>

          <div className="admin-tabs" role="group" aria-label="Admin sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`admin-tab${tab === t.id ? " active" : ""}`}
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => go(t.id)}
              >
                <Icon name={t.icon} />
                <span>{t.label}</span>
                {t.id === "inquiries" && stats?.newInquiries > 0 && <em className="tab-pill">{stats.newInquiries}</em>}
              </button>
            ))}
          </div>

          <div className="side-session">
            <span className="avatar role-admin">{initials}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
            <button type="button" className="icon-only" onClick={logout} aria-label="Sign out" title="Sign out">
              <Icon name="logout" />
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <div>
              <p className="crumbs">
                Admin Command Center <i>/</i> <span>{current.label}</span>
              </p>
              <h1>
                {tab === "overview" ? (
                  <>
                    Welcome back, <span>{user.name.split(" ")[0]}</span>
                  </>
                ) : (
                  current.label
                )}
              </h1>
            </div>
            <p className="live-pill">
              <span className="status-dot" /> Live · MongoDB
            </p>
          </header>

          {tab === "overview" && <Overview stats={stats} statsError={statsError} onRefresh={loadStats} go={go} />}
          {tab === "projects" && <ResourceManager resource={projectResource} onChanged={loadStats} autoNew={autoNew} />}
          {tab === "education" && <ResourceManager resource={qualificationResource} onChanged={loadStats} autoNew={autoNew} />}
          {tab === "contacts" && <ResourceManager resource={contactResource} onChanged={loadStats} autoNew={autoNew} />}
          {tab === "inquiries" && <InquiryManager onChanged={loadStats} />}
          {tab === "games" && <GamesConsole />}
          {tab === "downloads" && <DownloadsConsole />}
        </div>
      </div>
    </main>
  );
}
