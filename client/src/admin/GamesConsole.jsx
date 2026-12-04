import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/api.js";
import Icon from "../components/Icon.jsx";
import { browserGames } from "../data/siteData.js";
import { lastDays } from "./DownloadsConsole.jsx";
import { timeAgo } from "./time.js";

const REFRESH_MS = 20 * 1000;

/* 95 -> "1 min 35 s", 4000 -> "1 h 7 min" */
function duration(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

function GameStats({ game }) {
  const info = browserGames.find((g) => g.slug === game.slug) || {};
  const days = useMemo(() => lastDays(game.daily), [game.daily]);
  const peak = Math.max(1, ...days.map((d) => d.count));

  return (
    <article className="game-stats">
      <header className="game-stats-head">
        {info.thumbnail && <img src={info.thumbnail} alt="" className="game-stats-cover" />}
        <div>
          <p className="section-label">// Browser game</p>
          <h3>{game.name}</h3>
          <p className="muted">{info.category}</p>
        </div>
        <span className={`live-badge${game.playingNow > 0 ? " on" : ""}`}>
          <span className="status-dot" /> {game.playingNow} playing now
        </span>
        {info.playUrl && (
          <a className="btn secondary" href={info.playUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="play" /> Open game
          </a>
        )}
      </header>

      <div className="dl-metrics">
        <div className="dl-metric">
          <span className="dl-metric-label">Total plays</span>
          <strong>{game.total}</strong>
          <small>{game.lastWeek} in the last 7 days</small>
        </div>
        <div className="dl-metric">
          <span className="dl-metric-label">Players</span>
          <strong>{game.players}</strong>
          <small>
            different browsers · {game.members} member{game.members === 1 ? "" : "s"}
          </small>
        </div>
        <div className="dl-metric">
          <span className="dl-metric-label">Average play</span>
          <strong>{duration(game.avgSeconds)}</strong>
          <small>per session</small>
        </div>
        <div className="dl-metric">
          <span className="dl-metric-label">Time played</span>
          <strong>{duration(game.totalSeconds)}</strong>
          <small>all sessions together</small>
        </div>
      </div>

      {game.total === 0 ? (
        <div className="empty-panel">
          <Icon name="play" />
          <h3>No plays yet</h3>
          <p>Every time someone loads {game.name} in the browser it shows up here, with members by name and guests as Guest.</p>
        </div>
      ) : (
        <div className="dl-grid game-stats-grid">
          <div className="dl-card">
            <div className="mini-head">
              <h3>Plays · last 14 days</h3>
              <span className="muted">peak {peak}/day</span>
            </div>
            <div className="dl-chart" role="img" aria-label={days.map((d) => `${d.full}: ${d.count}`).join(", ")}>
              {days.map((d) => (
                <div key={d.key} className={`dl-col${d.today ? " today" : ""}`} title={`${d.full}: ${d.count} play${d.count === 1 ? "" : "s"}`}>
                  <span className="dl-bar" style={{ height: `${Math.max(d.count ? 8 : 2, (d.count / peak) * 100)}%` }}>
                    {d.count > 0 && <b>{d.count}</b>}
                  </span>
                  <small>{d.label}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="dl-card dl-feed-card">
            <div className="mini-head">
              <h3>
                <span className="status-dot" /> Latest sessions
              </h3>
              <span className="muted">latest {game.recent.length}</span>
            </div>
            <ul className="dl-feed">
              {game.recent.map((p) => (
                <li key={p._id}>
                  <span className={`avatar sm${p.role === "admin" ? " role-admin" : ""}${p.member ? "" : " guest"}`} aria-hidden="true">
                    {p.member
                      ? p.player
                          .split(/\s+/)
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "G"}
                  </span>
                  <div>
                    <p>
                      <strong>{p.player}</strong> {p.live ? "is playing" : "played"} <strong>{game.name}</strong>
                    </p>
                    <small>{p.live ? `${duration(p.seconds)} so far` : `for ${duration(p.seconds)}`}</small>
                  </div>
                  {p.live ? <span className="live-badge on small">Live</span> : <span className="dl-kind kind-game">{p.member ? "Member" : "Guest"}</span>}
                  <time dateTime={p.startedAt} title={new Date(p.startedAt).toLocaleString()}>
                    {timeAgo(p.startedAt)}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  );
}

/** Admin-only: the browser games, how many people are playing right now and how often they have been played. */
export default function GamesConsole() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.admin.plays());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh on its own while the tab is open, so "playing now" stays current
  useEffect(() => {
    load();
    const id = setInterval(() => !document.hidden && load(), REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const totalPlays = data?.games.reduce((sum, g) => sum + g.total, 0);

  return (
    <section className="admin-panel dl-console" aria-labelledby="h-games">
      <div className="admin-panel-head">
        <div>
          <p className="section-label">// Play Online</p>
          <h2 id="h-games">
            Games <span className="admin-count">{totalPlays ?? "··"}</span>
          </h2>
          <p className="panel-sub">
            Browser games anyone can play without an account. A play is counted when the game finishes loading; updates every 20 seconds.
          </p>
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
        data.games.map((game) => <GameStats key={game.slug} game={game} />)
      ) : null}
    </section>
  );
}
