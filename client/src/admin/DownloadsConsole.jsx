import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/api.js";
import Icon from "../components/Icon.jsx";
import { timeAgo } from "./time.js";

const KIND = { game: "Game", model: "3D model" };

/* Last 14 calendar days (local time), oldest first, filled with the server counts */
export function lastDays(daily) {
  const byDay = Object.fromEntries((daily || []).map((d) => [d.day, d.count]));
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.push({ key, label: d.toLocaleDateString(undefined, { weekday: "narrow" }), full: d.toLocaleDateString(), count: byDay[key] || 0, today: i === 0 });
  }
  return days;
}

/** Admin-only: who downloads the game and the 3D models, and how often. */
export default function DownloadsConsole() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api.admin.downloads());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const days = useMemo(() => lastDays(data?.daily), [data]);
  const peak = Math.max(1, ...days.map((d) => d.count));
  const topMax = Math.max(1, ...(data?.top || []).map((t) => t.count));
  const gameShare = data?.total ? Math.round((data.games / data.total) * 100) : 0;

  return (
    <section className="admin-panel dl-console" aria-labelledby="h-downloads">
      <div className="admin-panel-head">
        <div>
          <p className="section-label">// Distribution intel</p>
          <h2 id="h-downloads">
            Downloads <span className="admin-count">{data?.total ?? "··"}</span>
          </h2>
          <p className="panel-sub">Only signed-in members can download. Every game and 3D model download is recorded here.</p>
        </div>
        <div className="panel-tools">
          <button type="button" className="btn secondary" onClick={load} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <p className="data-state data-error">{error}</p>}

      {!data && loading ? (
        <div className="skeleton-table" aria-label="Loading">
          <span />
          <span />
          <span />
        </div>
      ) : data ? (
        <>
          <div className="dl-metrics">
            <div className="dl-metric">
              <span className="dl-metric-label">All time</span>
              <strong>{data.total}</strong>
              <small>downloads</small>
            </div>
            <div className="dl-metric">
              <span className="dl-metric-label">Last 7 days</span>
              <strong>{data.lastWeek}</strong>
              <small>downloads</small>
            </div>
            <div className="dl-metric">
              <span className="dl-metric-label">Members</span>
              <strong>{data.uniqueUsers}</strong>
              <small>unique downloaders</small>
            </div>
            <div className="dl-metric">
              <span className="dl-metric-label">Game vs 3D models</span>
              <strong>
                {data.games}
                <i>/</i>
                {data.models}
              </strong>
              <div className="dl-split" role="img" aria-label={`${gameShare}% game, ${100 - gameShare}% 3D models`}>
                <span style={{ width: `${data.total ? gameShare : 50}%` }} />
              </div>
            </div>
          </div>

          {data.total === 0 ? (
            <div className="empty-panel">
              <Icon name="download" />
              <h3>No downloads yet</h3>
              <p>When a signed-in member downloads the game or a 3D model, it shows up here with their name and the time.</p>
            </div>
          ) : (
            <div className="dl-grid">
              <div className="dl-card">
                <div className="mini-head">
                  <h3>Last 14 days</h3>
                  <span className="muted">peak {peak}/day</span>
                </div>
                <div className="dl-chart" role="img" aria-label={days.map((d) => `${d.full}: ${d.count}`).join(", ")}>
                  {days.map((d) => (
                    <div key={d.key} className={`dl-col${d.today ? " today" : ""}`} title={`${d.full}: ${d.count} download${d.count === 1 ? "" : "s"}`}>
                      <span className="dl-bar" style={{ height: `${Math.max(d.count ? 8 : 2, (d.count / peak) * 100)}%` }}>
                        {d.count > 0 && <b>{d.count}</b>}
                      </span>
                      <small>{d.label}</small>
                    </div>
                  ))}
                </div>
              </div>

              <div className="dl-card">
                <div className="mini-head">
                  <h3>Most downloaded</h3>
                </div>
                <ol className="dl-top">
                  {data.top.map((t, i) => (
                    <li key={`${t.kind}:${t.itemKey}`}>
                      <span className="dl-rank">{String(i + 1).padStart(2, "0")}</span>
                      <div className="dl-top-body">
                        <div className="dl-top-row">
                          <strong>{t.name}</strong>
                          <span className={`dl-kind kind-${t.kind}`}>{KIND[t.kind]}</span>
                          <b>{t.count}</b>
                        </div>
                        <div className="dl-meter">
                          <span style={{ width: `${(t.count / topMax) * 100}%` }} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="dl-card dl-feed-card">
                <div className="mini-head">
                  <h3>
                    <span className="status-dot" /> Live feed
                  </h3>
                  <span className="muted">latest {data.recent.length}</span>
                </div>
                <ul className="dl-feed">
                  {data.recent.map((r) => (
                    <li key={r._id}>
                      <span className={`avatar sm${r.userRole === "admin" ? " role-admin" : ""}`} aria-hidden="true">
                        {r.userName
                          .split(/\s+/)
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </span>
                      <div>
                        <p>
                          <strong>{r.userName}</strong> downloaded <strong>{r.itemName}</strong>
                        </p>
                        <small>{r.userEmail}</small>
                      </div>
                      <span className={`dl-kind kind-${r.kind}`}>{KIND[r.kind]}</span>
                      <time dateTime={r.createdAt} title={new Date(r.createdAt).toLocaleString()}>
                        {timeAgo(r.createdAt)}
                      </time>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
