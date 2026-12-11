import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import api from "../api/api.js";
import Icon from "../components/Icon.jsx";
import Reveal from "../components/Reveal.jsx";
import { useToast } from "../components/Toast.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { browserGames } from "../data/siteData.js";
import { boardRule, formatScore, ordinal } from "../data/scoreFormat.js";
import { timeAgo } from "../admin/time.js";

/*
 * Leaderboards
 *   /leaderboard          live totals, one card per game (record + runners-up), and the latest records
 *   /leaderboard/:game    one game: its boards, a podium, the full table, the time period, search, your place
 * Reading is public. Scores are saved from the game pages when a run ends (client/public/games/scores.js).
 */

const MEDALS = ["gold", "silver", "bronze"];
const PERIODS = [
  ["all", "All time"],
  ["month", "This month"],
  ["week", "This week"],
];
const gameInfo = (slug) => browserGames.find((g) => g.slug === slug);
const plural = (n, word) => `${Number(n).toLocaleString()} ${n === 1 ? word : `${word}s`}`;
const boardLink = (b) => `/leaderboard/${b.game}${b.id === b.game ? "" : `?board=${b.id}`}`;

function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | JGR Studios`;
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, [title]);
}

/** Every board with its top three, the site-wide totals and the latest records */
function useOverview(userId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api.scores
      .overview()
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.status === 0 ? "The leaderboard server is waking up. Refresh in a moment." : e.message));
    return () => {
      live = false;
    };
  }, [userId]);
  return { data, error };
}

/** Counts up to a number once it arrives (instant when the visitor prefers less motion) */
function useCountUp(target) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (target == null) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || target === 0) {
      setN(target);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 900);
      setN(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return n;
}

/* ================= small pieces ================= */

/** Initials on a colour picked from the name, so each player is easy to spot */
function Avatar({ name, size = "md" }) {
  const initials = String(name || "?")
    .replace(/\./g, "")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span className={`lb-avatar ${size}`} style={{ "--h": h }} aria-hidden="true">
      {initials}
    </span>
  );
}

function Rank({ rank }) {
  return rank <= 3 ? <span className={`lb-medal ${MEDALS[rank - 1]}`}>{rank}</span> : <span className="lb-rank">{rank}</span>;
}

function Loading({ rows = 3 }) {
  return (
    <div className="skeleton-table" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

function Stat({ label, value, sub, accent }) {
  return (
    <div className={`lb-stat${accent ? " accent" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}

function CountStat({ label, value }) {
  const n = useCountUp(value);
  return <Stat label={label} value={value == null ? "–" : n.toLocaleString()} />;
}

function AccountCta({ from }) {
  const { user } = useAuth();
  if (user) {
    return (
      <span className="lb-signed">
        <span className="status-dot" />
        <span>
          Signed in as <strong>{user.name.split(" ")[0]}</strong> · your runs save automatically
        </span>
      </span>
    );
  }
  return (
    <>
      <Link className="btn primary" to="/signup" state={{ from }}>
        <Icon name="user" /> Create a free account
      </Link>
      <Link className="btn secondary" to="/signin" state={{ from, reason: "Sign in to put your scores on the leaderboards." }}>
        Sign in
      </Link>
    </>
  );
}

/* ================= /leaderboard ================= */

function GameCard({ slug, boards, index }) {
  const game = gameInfo(slug);
  const main = boards[0];
  const [leader, ...rest] = main.top;
  const players = Math.max(...boards.map((b) => b.count));
  const runs = boards.reduce((n, b) => n + (b.runs || 0), 0);
  return (
    <Reveal as="article" className="lb-game" index={index}>
      {/* The whole card opens the game's leaderboard; the play button sits above it */}
      <Link to={`/leaderboard/${slug}`} className="lb-cover" aria-label={`${main.gameName} leaderboard`} />
      <div className="lb-game-media">
        {game?.thumbnail && <img src={game.thumbnail} alt="" loading="lazy" />}
        <div className="lb-game-title">
          <p>{boards.length > 1 ? `${boards.length} boards` : main.label}</p>
          <h3>{main.gameName}</h3>
        </div>
        {game && (
          <a
            className="lb-game-play"
            href={game.playUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Play ${main.gameName}`}
            title={`Play ${main.gameName}`}
          >
            <Icon name="play" />
          </a>
        )}
      </div>

      <div className="lb-game-body">
        <div className={`lb-record${leader ? "" : " empty"}`}>
          <span className="lb-record-label">
            <Icon name="trophy" /> {main.label}
          </span>
          {leader ? (
            <>
              <strong>{formatScore(leader.value, main.unit)}</strong>
              <span className="lb-record-by">
                <Avatar name={leader.name} size="xs" /> {leader.name}
                {leader.you && <em className="lb-you">You</em>}
              </span>
            </>
          ) : (
            <>
              <strong>—</strong>
              <span className="lb-record-by">No record yet. Set the first one.</span>
            </>
          )}
        </div>

        {rest.length > 0 && (
          <ol className="lb-runners">
            {rest.map((e) => (
              <li key={e.id} className={e.you ? "you" : undefined}>
                <Rank rank={e.rank} />
                <span>{e.name}</span>
                <strong>{formatScore(e.value, main.unit)}</strong>
              </li>
            ))}
          </ol>
        )}

        <div className="lb-game-foot">
          <span>
            {plural(players, "player")} · {plural(runs, "run")}
          </span>
          <span className="lb-game-go" aria-hidden="true">
            <Icon name="arrow" />
          </span>
        </div>
      </div>
    </Reveal>
  );
}

function LatestRecords({ recent, boards }) {
  const byId = new Map(boards.map((b) => [b.id, b]));
  return (
    <ol className="lb-feed">
      {recent.map((e) => {
        const b = byId.get(e.board);
        if (!b) return null;
        return (
          <li key={e.id} className={e.you ? "you" : undefined}>
            <Link to={boardLink(b)}>
              <Avatar name={e.name} />
              <span className="lb-feed-text">
                <strong>
                  {e.name}
                  {e.you && <em className="lb-you">You</em>}
                </strong>
                <span>
                  {b.kind === "total" ? "reached" : "set"} <b>{formatScore(e.value, b.unit)}</b> in {b.gameName}
                  {b.id !== b.game && ` · ${b.label}`}
                </span>
              </span>
              <time dateTime={e.achievedAt} title={new Date(e.achievedAt).toLocaleString()}>
                {timeAgo(e.achievedAt)}
              </time>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function Overview() {
  const { user } = useAuth();
  const { data, error } = useOverview(user?._id);
  usePageTitle("Leaderboards");

  const byGame = useMemo(() => {
    const map = new Map();
    for (const b of data?.boards || []) map.set(b.game, [...(map.get(b.game) || []), b]);
    return [...map.entries()];
  }, [data]);

  return (
    <>
      <header className="assets-hero play-hero lb-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="assets-hero-content">
          <p className="eyebrow">
            <span className="status-dot" /> Live rankings
          </p>
          <h1 className="glitch" data-text="LEADERBOARDS">
            LEADER<span>BOARDS</span>
          </h1>
          <p>
            The best runs in every JGR Studios browser game. Anyone can play; sign in and every run you finish is saved here
            automatically.
          </p>
          <div className="lb-hero-actions">
            <AccountCta from="/leaderboard" />
            <Link className="btn secondary" to="/play">
              <Icon name="play" /> Play a game
            </Link>
          </div>
          <div className="lb-stats lb-stats-hero">
            <CountStat label="Players ranked" value={data?.stats.players} />
            <CountStat label="Runs recorded" value={data?.stats.runs} />
            <CountStat label="Leaderboards" value={data?.stats.boards} />
          </div>
        </div>
      </header>

      <main className="lb-page">
        {error && <p className="lb-error">{error}</p>}

        <section aria-labelledby="lb-games">
          <div className="section-heading">
            <span>01</span>
            <div>
              <h2 id="lb-games">
                Every Game
                <span className="section-count">[{String(byGame.length || browserGames.length).padStart(2, "0")}]</span>
              </h2>
              <p>Pick a game for all of its boards, the full rankings and your own place.</p>
            </div>
          </div>
          {!data && !error && <Loading />}
          {data && (
            <div className="lb-games">
              {byGame.map(([slug, list], i) => (
                <GameCard key={slug} slug={slug} boards={list} index={i} />
              ))}
            </div>
          )}
        </section>

        {data && (
          <section aria-labelledby="lb-latest" className="lb-latest">
            <div className="section-heading">
              <span>02</span>
              <div>
                <h2 id="lb-latest">Latest Records</h2>
                <p>The newest results across every board.</p>
              </div>
            </div>
            {data.recent.length ? (
              <LatestRecords recent={data.recent} boards={data.boards} />
            ) : (
              <div className="empty-panel">
                <Icon name="trophy" />
                <h3>No runs yet</h3>
                <p>The first record is waiting. Sign in and play any game to set it.</p>
              </div>
            )}
          </section>
        )}

        <p className="lb-fine">
          Leaderboards show a first name and last initial, never your email. Results no real run can reach are refused, and
          records that look wrong are removed.
        </p>
      </main>
    </>
  );
}

/* ================= /leaderboard/:game ================= */

function RemoveButton({ entry, onRemove }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <span className="lb-confirm">
      <button type="button" className="danger" onClick={() => onRemove(entry)}>
        Remove
      </button>
      <button type="button" onClick={() => setConfirm(false)}>
        Keep
      </button>
    </span>
  ) : (
    <button
      type="button"
      className="lb-remove"
      aria-label={`Remove ${entry.name}'s entry`}
      title="Remove this entry"
      onClick={() => setConfirm(true)}
    >
      <Icon name="trash" />
    </button>
  );
}

function Row({ entry, board, admin, onRemove }) {
  return (
    <tr className={entry.you ? "you" : undefined}>
      <td className="c-rank">
        <Rank rank={entry.rank} />
      </td>
      <td className="c-name">
        <Avatar name={entry.name} size="sm" />
        <span>
          <strong>
            {entry.name}
            {entry.you && <em className="lb-you">You</em>}
          </strong>
          {entry.detail && <small>{entry.detail}</small>}
        </span>
      </td>
      <td className="c-runs">{entry.runs}</td>
      <td className="c-when">
        <time dateTime={entry.achievedAt} title={new Date(entry.achievedAt).toLocaleString()}>
          {timeAgo(entry.achievedAt)}
        </time>
      </td>
      <td className="c-value">{formatScore(entry.value, board.unit)}</td>
      {admin && (
        <td className="c-admin">
          <RemoveButton entry={entry} onRemove={onRemove} />
        </td>
      )}
    </tr>
  );
}

/** First, second and third, with the winner in the middle */
function Podium({ entries, board }) {
  const slots = [1, 0, 2].map((i) => ({ place: i + 1, entry: entries[i] }));
  return (
    <ol className="lb-podium">
      {slots.map(({ place, entry }) => (
        <li key={place} className={`p${place}${entry?.you ? " you" : ""}${entry ? "" : " open"}`}>
          <div className="lb-podium-who">
            {entry ? <Avatar name={entry.name} size="lg" /> : <span className="lb-avatar lg ghost">?</span>}
            <span className={`lb-medal ${MEDALS[place - 1]}`}>{place}</span>
          </div>
          <strong className="lb-podium-name">
            {entry ? entry.name : "Open spot"}
            {entry?.you && <em className="lb-you">You</em>}
          </strong>
          <span className="lb-podium-value">{entry ? formatScore(entry.value, board.unit) : "—"}</span>
          <small>{entry ? entry.detail || timeAgo(entry.achievedAt) : "Could be you"}</small>
          <span className="lb-podium-step" aria-hidden="true">
            {place}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** How far the member is from the next place up */
function NextTarget({ me, entries, board }) {
  if (!me || me.rank <= 1) return null;
  const above = entries.find((e) => e.rank === me.rank - 1);
  if (!above) return null;
  const faster = board.order === "asc";
  const gap = faster ? Math.max(0.1, me.value - above.value + 0.1) : Math.max(1, above.value - me.value + 1);
  const amount = faster
    ? `${gap.toFixed(1)}s faster`
    : board.unit === "points"
      ? `${gap.toLocaleString()} more points`
      : `${formatScore(gap, board.unit)} more`;
  return (
    <p className="lb-next">
      <Icon name="arrow" />
      <span>
        <strong>{amount}</strong> to pass {above.name} for {ordinal(above.rank)}
      </span>
    </p>
  );
}

function GameBoards({ slug }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { data, error } = useOverview(user?._id);
  const [detail, setDetail] = useState(null);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");

  const all = data?.boards;
  const boards = useMemo(() => (all ? all.filter((b) => b.game === slug) : null), [all, slug]);
  const board = boards?.find((b) => b.id === params.get("board")) || boards?.[0];
  const periodOk = board?.kind === "best";
  const period = periodOk && PERIODS.some(([p]) => p === params.get("period")) ? params.get("period") : "all";
  const game = gameInfo(slug);
  const name = boards?.[0]?.gameName || game?.title || "Game";
  usePageTitle(`${name} Leaderboard`);

  // The selected board in full (only its id matters: the board object is rebuilt from the overview)
  const boardId = board?.id;
  useEffect(() => {
    if (!boardId) return undefined;
    let live = true;
    setDetail(null);
    api.scores
      .board(boardId, { limit: 50, period })
      .then((d) => live && setDetail(d))
      .catch((e) => live && setDetail({ error: e.message }));
    return () => {
      live = false;
    };
  }, [boardId, period, user?._id, reload]);

  if (all && boards.length === 0) return <Navigate to="/leaderboard" replace />;

  /** Change the board or period in the address, so the view can be shared */
  const setView = (patch) => {
    const next = { board: board.id, period, ...patch };
    const out = {};
    if (next.board !== boards[0].id) out.board = next.board;
    if (next.period !== "all" && BOARD_KIND(boards, next.board) === "best") out.period = next.period;
    setParams(out, { replace: true });
    setQuery("");
  };

  const entries = detail?.entries || [];
  const q = query.trim().toLowerCase();
  const shown = q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : isAdmin ? entries : entries.slice(3);
  const youShown = entries.some((e) => e.you);
  const others = all ? [...new Set(all.map((b) => b.game))].filter((g) => g !== slug) : [];
  const players = boards ? Math.max(0, ...boards.map((b) => b.count)) : null;
  const runs = boards ? boards.reduce((n, b) => n + (b.runs || 0), 0) : null;
  const record = board?.top[0];
  const periodName = PERIODS.find(([p]) => p === period)[1].toLowerCase();

  async function remove(entry) {
    try {
      await api.scores.remove(entry.id);
      toast.success(`Removed ${entry.name} from ${board.label}.`);
      setReload((n) => n + 1);
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <>
      <header className="lb-hero-game">
        {game?.thumbnail && <img className="lb-hero-bg" src={game.thumbnail} alt="" />}
        <div className="lb-hero-inner">
          <Link to="/leaderboard" className="lb-back">
            <Icon name="arrow" /> All leaderboards
          </Link>
          <p className="eyebrow">
            <span className="status-dot" /> {game?.category || "Browser game"}
          </p>
          <h1>{name}</h1>
          <div className="lb-hero-actions lb-hero-actions-left">
            {game && (
              <a className="btn primary" href={game.playUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="play" /> Play {name}
              </a>
            )}
            <AccountCta from={`/leaderboard/${slug}`} />
          </div>
          <div className="lb-stats">
            <Stat
              accent
              label={board ? `Record · ${board.label}` : "Record"}
              value={record ? formatScore(record.value, board.unit) : "—"}
              sub={record ? `by ${record.name}` : "Not set yet"}
            />
            <Stat label="Players" value={players == null ? "–" : players.toLocaleString()} />
            <Stat label="Runs played" value={runs == null ? "–" : runs.toLocaleString()} />
            <Stat
              label="Your place"
              value={!user ? "Guest" : detail?.me ? ordinal(detail.me.rank) : "—"}
              sub={!user ? "Sign in to rank" : detail?.me ? `of ${detail.count}` : "Not ranked yet"}
            />
          </div>
        </div>
      </header>

      <main className="lb-page">
        {error && <p className="lb-error">{error}</p>}
        {!boards && !error && <Loading />}

        {board && (
          <div className="lb-layout">
            <section className="lb-board" aria-labelledby="lb-title">
              {boards.length > 1 && (
                <div className="lb-chips" role="tablist" aria-label={`${name} boards`}>
                  {boards.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={b.id === board.id}
                      onClick={() => setView({ board: b.id, period: "all" })}
                    >
                      {b.label}
                      <span>{b.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <header className="lb-board-head">
                <div>
                  <h2 id="lb-title">{board.label}</h2>
                  <p className="lb-rule">
                    {boardRule(board)} · {plural(detail?.count ?? board.count, "player")}
                    {period !== "all" && detail ? ` ${periodName}` : ""}
                  </p>
                </div>
                <div className="lb-tools">
                  {periodOk && (
                    <div className="lb-seg" role="group" aria-label="Time period">
                      {PERIODS.map(([p, label]) => (
                        <button key={p} type="button" aria-pressed={p === period} onClick={() => setView({ period: p })}>
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="lb-search">
                    <Icon name="search" />
                    <span className="sr-only">Find a player</span>
                    <input
                      type="search"
                      placeholder="Find a player"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      disabled={!entries.length}
                    />
                  </label>
                </div>
              </header>

              {!detail ? (
                <Loading rows={4} />
              ) : detail.error ? (
                <p className="lb-error">{detail.error}</p>
              ) : entries.length === 0 ? (
                <div className="empty-panel">
                  <Icon name="trophy" />
                  <h3>{period === "all" ? "No scores yet" : `No records set ${periodName}`}</h3>
                  <p>
                    {period === "all"
                      ? `Be the first: finish a run in ${name} while signed in.`
                      : `${plural(detail.total, "player")} on the all-time board.`}
                  </p>
                  {period !== "all" && (
                    <button type="button" className="btn secondary" onClick={() => setView({ period: "all" })}>
                      Show all time
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {!q && <Podium entries={entries} board={board} />}
                  {(shown.length > 0 || (detail.me && !youShown)) && (
                    <table className="lb-table">
                      <thead>
                        <tr>
                          <th scope="col" className="c-rank">
                            #
                          </th>
                          <th scope="col">Player</th>
                          <th scope="col" className="c-runs">
                            Runs
                          </th>
                          <th scope="col" className="c-when">
                            {board.kind === "total" ? "Last match" : "Set"}
                          </th>
                          <th scope="col" className="c-value">
                            {board.unit === "time" ? "Time" : board.unit === "points" ? "Score" : board.label}
                          </th>
                          {isAdmin && (
                            <th scope="col" className="c-admin">
                              <span className="sr-only">Admin</span>
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {shown.map((e) => (
                          <Row key={e.id} entry={e} board={board} admin={isAdmin} onRemove={remove} />
                        ))}
                        {!q && detail.me && !youShown && (
                          <>
                            <tr className="gap" aria-hidden="true">
                              <td colSpan={isAdmin ? 6 : 5}>···</td>
                            </tr>
                            <Row entry={detail.me} board={board} admin={isAdmin} onRemove={remove} />
                          </>
                        )}
                      </tbody>
                    </table>
                  )}
                  {q && shown.length === 0 && <p className="lb-none">No player in the top {entries.length} matches “{query}”.</p>}
                </>
              )}
            </section>

            <aside className="lb-side">
              <div className="lb-card lb-you-card">
                <h3>
                  <Icon name="trophy" /> Your place
                </h3>
                {!user ? (
                  <>
                    <p>Playing as a guest. Sign in and your next run is saved; a run finished while signed out waits in your browser.</p>
                    <div className="lb-card-actions">
                      <Link className="btn primary" to="/signin" state={{ from: `/leaderboard/${slug}` }}>
                        Sign in
                      </Link>
                      <Link className="btn secondary" to="/signup" state={{ from: `/leaderboard/${slug}` }}>
                        Create account
                      </Link>
                    </div>
                  </>
                ) : detail?.me ? (
                  <>
                    <div className="lb-place">
                      <strong>{ordinal(detail.me.rank)}</strong>
                      <span>
                        of {detail.count}
                        <b>{formatScore(detail.me.value, board.unit)}</b>
                      </span>
                    </div>
                    <div className="lb-meter" aria-hidden="true">
                      <span style={{ width: `${Math.max(4, 100 - ((detail.me.rank - 1) / Math.max(1, detail.count)) * 100)}%` }} />
                    </div>
                    <p className="lb-meter-label">
                      {detail.me.rank === 1
                        ? "You hold the record."
                        : `Top ${Math.max(1, Math.round((detail.me.rank / detail.count) * 100))}% of players`}
                    </p>
                    <NextTarget me={detail.me} entries={entries} board={board} />
                  </>
                ) : (
                  <p>
                    {period === "all"
                      ? "No score on this board yet. Finish a run while signed in and it shows up here."
                      : `You have not set a record ${periodName}.`}
                  </p>
                )}
              </div>

              {boards.length > 1 && (
                <div className="lb-card">
                  <h3>All {name} boards</h3>
                  <ul className="lb-tops">
                    {boards.map((b) => (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => setView({ board: b.id, period: "all" })}
                          aria-current={b.id === board.id || undefined}
                        >
                          <span>{b.label}</span>
                          <strong>{b.top[0]?.name || "No record yet"}</strong>
                          <em>{b.top[0] ? formatScore(b.top[0].value, b.unit) : ""}</em>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {others.length > 0 && (
                <div className="lb-card">
                  <h3>Other games</h3>
                  <ul className="lb-others">
                    {others.map((g) => {
                      const info = gameInfo(g);
                      const top = all.find((b) => b.game === g);
                      return (
                        <li key={g}>
                          <Link to={`/leaderboard/${g}`}>
                            {info?.thumbnail && <img src={info.thumbnail} alt="" loading="lazy" />}
                            <span>
                              {top.gameName}
                              <small>{top.top[0] ? `Record ${formatScore(top.top[0].value, top.unit)}` : "No record yet"}</small>
                            </span>
                            <Icon name="arrow" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

const BOARD_KIND = (boards, id) => boards.find((b) => b.id === id)?.kind;

/** /leaderboard and /leaderboard/:game */
export default function LeaderboardPage() {
  const { game } = useParams();
  const [params] = useSearchParams();
  // Earlier links were /leaderboard?board=<id>: send them to that game's page
  const legacy = params.get("board");
  if (!game && legacy) {
    const slug = legacy.split("-")[0];
    return <Navigate to={`/leaderboard/${slug}${legacy.includes("-") ? `?board=${legacy}` : ""}`} replace />;
  }
  return game ? <GameBoards key={game} slug={game} /> : <Overview />;
}
