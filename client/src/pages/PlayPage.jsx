import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import Icon from "../components/Icon.jsx";
import { useTilt } from "../hooks/effects.js";
import { browserGames } from "../data/siteData.js";

const pad = (n) => String(n).padStart(2, "0");

/* The first browser game, shown large at the top of the page */
function Spotlight({ game }) {
  const mediaRef = useRef(null);
  useTilt(mediaRef, { tilt: true });

  return (
    <section className="play-spotlight" aria-labelledby="spotlight-title">
      <Reveal className="spotlight-panel">
        <a
          ref={mediaRef}
          className="spotlight-media"
          href={game.playUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Play ${game.title} in your browser`}
        >
          <img src={game.thumbnail} alt={game.thumbnailAlt || game.title} />
          <span className="spotlight-play" aria-hidden="true">
            <Icon name="play" />
          </span>
          <span className="card-badge">
            <span className="status-dot live" /> Featured
          </span>
        </a>

        <div className="spotlight-info">
          {game.category && <p className="game-tag">{game.category}</p>}
          <h2 id="spotlight-title">{game.title}</h2>
          <p className="spotlight-desc">{game.description}</p>

          {game.stats?.length > 0 && (
            <dl className="spotlight-stats">
              {game.stats.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="card-actions">
            <a
              className="btn card-btn primary"
              href={game.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={game.playTitle || undefined}
            >
              <Icon name="play" />
              Play in Browser
            </a>
            <Link className="btn card-btn tertiary" to={`/leaderboard/${game.slug}`}>
              <Icon name="trophy" />
              Leaderboard
            </Link>
            {game.howTo?.length > 0 && (
              <a className="btn card-btn tertiary" href="#how-to-play">
                How to Play
              </a>
            )}
          </div>
        </div>
      </Reveal>

      {(game.howTo?.length > 0 || game.controls?.length > 0) && (
        <div className="spotlight-guide" id="how-to-play">
          {game.howTo?.length > 0 && (
            <Reveal className="guide-block">
              <p className="section-label">// How to Play</p>
              <ol className="guide-steps">
                {game.howTo.map((step, i) => (
                  <li key={step.title}>
                    <span className="guide-num">{pad(i + 1)}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          )}

          {game.controls?.length > 0 && (
            <Reveal className="guide-block" index={1}>
              <p className="section-label">// Controls</p>
              <ul className="guide-controls">
                {game.controls.map((c) => (
                  <li key={c.action}>
                    <span>{c.action}</span>
                    <span className="keys">
                      {c.keys.map((k, i) =>
                        k === "or" ? (
                          <em key={`or-${i}`}>or</em>
                        ) : (
                          <kbd key={`${k}-${i}`}>{k}</kbd>
                        ),
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {game.touchNote && <p className="guide-note">{game.touchNote}</p>}
            </Reveal>
          )}
        </div>
      )}
    </section>
  );
}

/** Play Online page: browser games that need no download or account */
export default function PlayPage() {
  useEffect(() => {
    document.title = "Play Online | JGR Studios";
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, []);

  // The spotlight shows the game marked `featured` in siteData.js, or the first game.
  const featured = browserGames.find((g) => g.featured) || browserGames[0];

  return (
    <>
      <header className="assets-hero play-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="assets-hero-content">
          <p className="eyebrow">
            <span className="status-dot" /> Browser Arcade
          </p>
          <h1 className="glitch" data-text="PLAY ONLINE">
            PLAY <span>ONLINE</span>
          </h1>
          <p>
            Small, complete games built by JGR Studios that run right here in your browser. Pick one, press play, and
            you are in.
          </p>
          <ul className="play-perks" aria-label="What you need">
            <li>
              <Icon name="download" /> No download
            </li>
            <li>
              <Icon name="user" /> No account needed
            </li>
            <li>
              <Icon name="phone" /> Desktop &amp; mobile
            </li>
          </ul>
          <p className="play-lb-link">
            <Link to="/leaderboard" className="btn secondary">
              <Icon name="trophy" /> Leaderboards
            </Link>
          </p>
        </div>
      </header>

      {featured && <Spotlight game={featured} />}

      <main className="play-library">
        <div className="section-heading">
          <span>{pad(1)}</span>
          <div>
            <h2>
              All Games
              <span className="section-count">[{pad(browserGames.length)}]</span>
            </h2>
            <p>Every browser game in one place. New ones are added here as they ship.</p>
          </div>
        </div>

        <div className="grid play-grid">
          {browserGames.map((game, i) => (
            <ProjectCard key={game.slug} project={game} index={i} indexPrefix="P" />
          ))}
          <Reveal className="play-next" index={browserGames.length} aria-label="More browser games coming">
            <span className="play-next-index">P—{pad(browserGames.length + 1)}</span>
            <Icon name="plus" />
            <p className="play-next-title">Next game in development</p>
            <p className="play-next-text">New browser games land here as they ship.</p>
          </Reveal>
        </div>
      </main>

      <section className="asset-license">
        <Reveal className="license-panel">
          <p className="section-label">// Before You Play</p>
          <h2>RUNS IN YOUR BROWSER</h2>
          <p>
            Each game downloads when you press play, then runs entirely in the page. Use a recent version of Chrome,
            Edge, Firefox or Safari on desktop or mobile, and play with sound on for the best experience. Looking for the
            bigger projects?{" "}
            <Link to="/games">See the Featured Worlds</Link>.
          </p>
        </Reveal>
      </section>
    </>
  );
}
