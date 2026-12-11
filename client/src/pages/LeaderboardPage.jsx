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
 *   /leaderboard          every game at a glance (its main board's top three)
 *   /leaderboard/:game    one game: all of its boards, the full table, your place
 * Reading is public. Scores are saved from the game pages when a run ends (client/public/games/scores.js).
 */

const MEDALS = ["gold", "silver", "bronze"];
const gameInfo = (slug) => browserGames.find((g) => g.slug === slug);
const plural = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`;

function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | JGR Studios`;
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, [title]);
}

/** Every board with its top three; fetched again when the signed-in member changes */
function useOverview(userId) {
  const [boards, setBoards] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api.scores
      .overview()
      .then((d) => live && setBoards(d.boards))
      .catch((e) => live && setError(e.status === 0 ? "The leaderboard server is waking up. Refresh in a moment." : e.message));
    return () => {
      live = false;
    };
  }, [userId]);
  return { boards, error };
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

function AccountCta({ from }) {
  const { user } = useAuth();
  if (user) {
    return (
      <span className="lb-signed">
        <Icon name="user" /> Playing as <strong>{user.name.split(" ")[0]}</strong>, your scores save automatically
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

function GameTile({ slug, boards, index }) {
  const game = gameInfo(slug);
  const main = boards[0];
  const players = Math.max(...boards.map((b) => b.count));
  return (
    <Reveal as="article" className="lb-tile" index={index}>
      <Link to={`/leaderboard/${slug}`} className="lb-tile-media" aria-label={`${main.gameName} leaderboard`}>
        {game?.thumbnail && <img src={game.thumbnail} alt="" loading="lazy" />}
        <span className="lb-tile-count">{plural(players, "player")}</span>
      </Link>
      <div className="lb-tile-body">
        <p className="game-tag">{boards.length > 1 ? `${boards.length} boards` : main.label}</p>
        <h2>{main.gameName}</h2>
        <p className="lb-tile-board">{boards.length > 1 ? `${main.label} · top three` : "Top three"}</p>
        <ol className="lb-podium">
          {main.top.length === 0 && <li className="lb-none">No scores yet. Set the first record.</li>}
          {main.top.map((e) => (
            <li key={e.id} className={e.you ? "you" : undefined}>
              <Rank rank={e.rank} />
              <span>{e.name}</span>
              <strong>{formatScore(e.value, main.unit)}</strong>
            </li>
          ))}
        </ol>
        <div className="card-actions">
          <Link className="btn card-btn primary" to={`/leaderboard/${slug}`}>
            <Icon name="trophy" /> Leaderboard
          </Link>
          {game && (
            <a className="btn card-btn tertiary" href={game.playUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="play" /> Play
            </a>
          )}
        </div>
      </div>
    </Reveal>
  );
}

function Overview() {
  const { user } = useAuth();
  const { boards, error } = useOverview(user?._id);
  usePageTitle("Leaderboards");

  const byGame = useMemo(() => {
    const map = new Map();
    for (const b of boards || []) map.set(b.game, [...(map.get(b.game) || []), b]);
    return [...map.entries()];
  }, [boards]);

  return (
    <>
      <header className="assets-hero play-hero lb-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="assets-hero-content">
          <p className="eyebrow">
            <span className="status-dot" /> Browser Arcade
          </p>
          <h1 className="glitch" data-text="LEADERBOARDS">
            LEADER<span>BOARDS</span>
          </h1>
          <p>
            The best runs in every JGR Studios browser game. Anyone can play; sign in and your scores are saved here as
            soon as a run ends.
          </p>
          <div className="lb-hero-actions">
            <AccountCta from="/leaderboard" />
            <Link className="btn secondary" to="/play">
              <Icon name="play" /> Play a game
            </Link>
          </div>
        </div>
      </header>

      <main className="lb-page">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h2>
              Every Game
              <span className="section-count">[{String(byGame.length || browserGames.length).padStart(2, "0")}]</span>
            </h2>
            <p>Pick a game to see all of its boards, the full rankings and your own place.</p>
          </div>
        </div>
        {error && <p className="lb-error">{error}</p>}
        {!boards && !error && <Loading />}
        {boards && (
          <div className="lb-tiles">
            {byGame.map(([slug, list], i) => (
              <GameTile key={slug} slug={slug} boards={list} index={i} />
            ))}
          </div>
        )}
        <p className="lb-fine lb-fine-center">
          Leaderboards show a first name and last initial, never your email. Results no real run can reach are refused, and
          records that look wrong are removed.
        </p>
      </main>
    </>
  );
}

/* ================= /leaderboard/:game ================= */

function Row({ entry, board, canRemove, onRemove }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <tr className={entry.you ? "you" : undefined}>
      <td className="c-rank">
        <Rank rank={entry.rank} />
      </td>
      <td className="c-name">
        <strong>
          {entry.name}
          {entry.you && <span className="lb-you">You</span>}
        </strong>
        {entry.detail && <small>{entry.detail}</small>}
      </td>
      <td className="c-when">
        <time dateTime={entry.achievedAt} title={new Date(entry.achievedAt).toLocaleString()}>
          {timeAgo(entry.achievedAt)}
        </time>
      </td>
      <td className="c-value">{formatScore(entry.value, board.unit)}</td>
      {canRemove && (
        <td className="c-admin">
          {confirm ? (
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
          )}
        </td>
      )}
    </tr>
  );
}

function GameBoards({ slug }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { boards: all, error } = useOverview(user?._id);
  const [detail, setDetail] = useState(null);
  const [reload, setReload] = useState(0);

  const boards = useMemo(() => (all ? all.filter((b) => b.game === slug) : null), [all, slug]);
  const board = boards?.find((b) => b.id === params.get("board")) || boards?.[0];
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
      .board(boardId, 50)
      .then((d) => live && setDetail(d))
      .catch((e) => live && setDetail({ error: e.message }));
    return () => {
      live = false;
    };
  }, [boardId, user?._id, reload]);

  if (all && boards.length === 0) return <Navigate to="/leaderboard" replace />;

  const pick = (id) => setParams(id === boards[0].id ? {} : { board: id }, { replace: true });
  const youShown = detail?.entries?.some((e) => e.you);
  const others = all ? [...new Set(all.map((b) => b.game))].filter((g) => g !== slug) : [];
  const players = boards ? Math.max(0, ...boards.map((b) => b.count)) : 0;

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
      <header className="lb-game-hero">
        {game?.thumbnail && <img className="lb-game-bg" src={game.thumbnail} alt="" />}
        <div className="lb-game-hero-inner">
          <Link to="/leaderboard" className="lb-back">
            <Icon name="arrow" /> All leaderboards
          </Link>
          <p className="eyebrow">
            <span className="status-dot" /> {game?.category || "Browser game"}
          </p>
          <h1>{name}</h1>
          <p className="lb-game-sub">{boards ? `${plural(boards.length, "leaderboard")} · ${plural(players, "player")}` : " "}</p>
          <div className="lb-hero-actions lb-hero-actions-left">
            {game && (
              <a className="btn primary" href={game.playUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="play" /> Play {name}
              </a>
            )}
            <AccountCta from={`/leaderboard/${slug}`} />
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
                    <button key={b.id} type="button" role="tab" aria-selected={b.id === board.id} onClick={() => pick(b.id)}>
                      {b.label}
                      <span>{b.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <header className="lb-board-head">
                <div>
                  <p className="section-label">// {name}</p>
                  <h2 id="lb-title">{board.label}</h2>
                  <p className="lb-rule">
                    {boardRule(board)} · {plural(detail?.count ?? board.count, "player")}
                  </p>
                </div>
              </header>

              {!detail ? (
                <Loading />
              ) : detail.error ? (
                <p className="lb-error">{detail.error}</p>
              ) : detail.entries.length === 0 ? (
                <div className="empty-panel">
                  <Icon name="trophy" />
                  <h3>No scores yet</h3>
                  <p>Be the first: finish a run in {name} while signed in.</p>
                </div>
              ) : (
                <table className="lb-table">
                  <thead>
                    <tr>
                      <th scope="col" className="c-rank">
                        #
                      </th>
                      <th scope="col">Player</th>
                      <th scope="col" className="c-when">
                        When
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
                    {detail.entries.map((e) => (
                      <Row key={e.id} entry={e} board={board} canRemove={isAdmin} onRemove={remove} />
                    ))}
                    {detail.me && !youShown && (
                      <>
                        <tr className="gap" aria-hidden="true">
                          <td colSpan={isAdmin ? 5 : 4}>···</td>
                        </tr>
                        <Row entry={detail.me} board={board} canRemove={isAdmin} onRemove={remove} />
                      </>
                    )}
                  </tbody>
                </table>
              )}
            </section>

            <aside className="lb-side">
              <div className="lb-card">
                <h3>
                  <Icon name="trophy" /> Your place
                </h3>
                {!user ? (
                  <p>
                    You are playing as a guest.{" "}
                    <Link to="/signin" state={{ from: `/leaderboard/${slug}` }}>
                      Sign in
                    </Link>{" "}
                    or <Link to="/signup">create an account</Link>, and your next run is saved. A score you finish while
                    signed out waits in your browser until you sign in.
                  </p>
                ) : detail?.me ? (
                  <p className="lb-place">
                    <strong>{ordinal(detail.me.rank)}</strong> of {detail.count} with {formatScore(detail.me.value, board.unit)}
                  </p>
                ) : (
                  <p>No score on this board yet. Finish a run while signed in and it shows up here.</p>
                )}
              </div>

              {boards.length > 1 && (
                <div className="lb-card">
                  <h3>Leaders in {name}</h3>
                  <ul className="lb-tops">
                    {boards.map((b) => (
                      <li key={b.id}>
                        <button type="button" onClick={() => pick(b.id)} aria-current={b.id === board.id || undefined}>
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
                      return (
                        <li key={g}>
                          <Link to={`/leaderboard/${g}`}>
                            {info?.thumbnail && <img src={info.thumbnail} alt="" loading="lazy" />}
                            <span>{all.find((b) => b.game === g).gameName}</span>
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
