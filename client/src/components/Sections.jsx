import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import Reveal, { SectionHead } from "./Reveal.jsx";
import ProjectCard from "./ProjectCard.jsx";
import Icon from "./Icon.jsx";
import { useCountUp, useInView } from "../hooks/effects.js";
import { browserGames } from "../data/siteData.js";

/* Loading / error / empty messages shared by the data-driven sections */
export function DataState({ loading, error, empty, emptyText, onRetry }) {
  if (loading) {
    return (
      <div className="data-state" role="status">
        <span className="data-spinner" aria-hidden="true" /> Loading from database…
      </div>
    );
  }
  if (error) {
    return (
      <div className="data-state data-error" role="alert">
        Could not load data: {error}
        {onRetry && (
          <button type="button" className="btn card-btn tertiary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }
  if (empty) return <div className="data-state">{emptyText}</div>;
  return null;
}

/* "Achievement Unlocked - Explorer" toast, shown the first time the projects are seen */
function Achievement() {
  const [show, setShow] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timers = [
      setTimeout(() => setShow(true), 100),
      setTimeout(() => setShow(false), 4500),
      setTimeout(() => setGone(true), 5100),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);
  if (gone) return null;
  return createPortal(
    <div className={`achievement${show ? " show" : ""}`} role="status">
      <div className="achievement-icon">🏆</div>
      <div>
        <h4>Achievement Unlocked</h4>
        <p>Explorer</p>
        <small>Viewed Featured Projects</small>
      </div>
    </div>,
    document.body,
  );
}

/** 02 // Featured Worlds - project cards loaded from MongoDB */
export function FeaturedProjects({ projects, loading, error, onRetry, index = "02" }) {
  const [ref, seen] = useInView({ threshold: 0.3, rootMargin: "0px" });
  const featured = projects.filter((p) => p.status !== "upcoming");

  return (
    <section id="games" className="section" ref={ref}>
      <SectionHead index={index} label="Featured Worlds" title="Featured Projects" />
      <DataState
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={!loading && !error && featured.length === 0}
        emptyText="No featured projects yet."
      />
      {featured.length > 0 && (
        <div className="grid">
          {featured.map((project, i) => (
            <ProjectCard key={project._id} project={project} index={i} />
          ))}
        </div>
      )}
      {seen && featured.length > 0 && <Achievement />}
    </section>
  );
}

function UpcomingCard({ project, index }) {
  const [ref, inView] = useInView({ threshold: 0.5, rootMargin: "0px" });
  const progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
  const shown = useCountUp(progress, inView);
  const phases = project.phases || [];
  const currentIndex = phases.indexOf(project.currentPhase);

  return (
    <Reveal className="upcoming-card" index={index}>
      <div className="upcoming-scan" aria-hidden="true" />
      <div className="upcoming-info">
        <p className="game-tag">
          <span className="status-dot live" /> {project.category || "Work in progress"}
        </p>
        <h3>{project.title}</h3>
        <p className="game-desc">{project.description}</p>
      </div>

      <div className="upcoming-progress" ref={ref}>
        <div className="progress-head">
          <span>{project.currentPhase ? `${project.currentPhase} Phase` : "Progress"}</span>
          <span className="progress-value">{shown}%</span>
        </div>
        <div
          className="progress-bar-container"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${project.title} progress`}
        >
          <div className="progress-bar" style={{ width: inView ? `${progress}%` : 0 }} />
        </div>
        {phases.length > 0 && (
          <ul className="phases">
            {phases.map((phase, i) => (
              <li
                key={phase}
                className={i < currentIndex ? "done" : i === currentIndex ? "current" : undefined}
              >
                {phase}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Reveal>
  );
}

/** 03 // In Development - projects with status "upcoming" */
/** 03 // Play Online - small browser games (no download or account needed) */
export function PlayOnlineSection({ index = "03" }) {
  return (
    <section id="play" className="section">
      <SectionHead index={index} label="Play Online" title="Browser Games" />
      <Reveal as="p" className="section-intro">
        Small, complete games you can play right here. No download or account: they run in the browser on desktop and
        mobile.
      </Reveal>
      <div className="grid play-grid">
        {browserGames.map((game, i) => (
          <ProjectCard key={game.slug} project={game} index={i} indexPrefix="P" />
        ))}
        <Reveal className="play-next" aria-label="More browser games coming">
          <span className="play-next-index">P—{String(browserGames.length + 1).padStart(2, "0")}</span>
          <Icon name="plus" />
          <p className="play-next-title">Next game in development</p>
          <p className="play-next-text">New browser games land here as they ship.</p>
        </Reveal>
      </div>
      <Reveal className="play-all">
        <Link to="/play" className="btn secondary magnetic">
          <span>View All Games</span>
          <Icon name="arrow" />
        </Link>
      </Reveal>
    </section>
  );
}

export function UpcomingSection({ projects, loading, error, onRetry, index = "04" }) {
  const upcoming = projects.filter((p) => p.status === "upcoming");
  return (
    <section id="upcoming" className="section">
      <SectionHead index={index} label="In Development" title="In Active Blockout" />
      <DataState
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={!loading && !error && upcoming.length === 0}
        emptyText="Nothing in blockout right now."
      />
      <div className="upcoming-list">
        {upcoming.map((project, i) => (
          <UpcomingCard key={project._id} project={project} index={i} />
        ))}
      </div>
    </section>
  );
}

/** 04 // Education - qualifications loaded from MongoDB */
export function EducationSection({ qualifications, loading, error, onRetry, index = "05" }) {
  return (
    <section id="education" className="section">
      <SectionHead index={index} label="Education" title="Qualifications" />
      <DataState
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={!loading && !error && qualifications.length === 0}
        emptyText="No qualifications have been added yet."
      />
      <div className="edu-list">
        {qualifications.map((q, i) => (
          <Reveal as="article" className="edu-card" key={q._id} index={i}>
            <div className="edu-timeline">
              <span className="edu-dates">
                {q.startDate || "—"}
                <i aria-hidden="true">→</i>
                {q.endDate || "Present"}
              </span>
              <span className={`edu-status edu-status-${(q.status || "").replace(/\s+/g, "-").toLowerCase()}`}>
                {q.status === "In progress" && <span className="status-dot live" />} {q.status}
              </span>
            </div>
            <div className="edu-body">
              {q.credential && <p className="game-tag">{q.credential}</p>}
              <h3>{q.program}</h3>
              <p className="edu-school">
                {q.institution}
                {q.location ? ` · ${q.location}` : ""}
              </p>
              {q.description && <p className="game-desc">{q.description}</p>}
              {q.courses?.length > 0 && (
                <>
                  <p className="edu-courses-label">Courses</p>
                  <ul className="edu-courses">
                    {q.courses.map((course) => (
                      <li key={course}>{course}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
