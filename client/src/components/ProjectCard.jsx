import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import Icon from "./Icon.jsx";
import { useMediaModal } from "./MediaModal.jsx";
import { useTilt } from "../hooks/effects.js";
import api from "../api/api.js";
import DownloadGate from "./DownloadGate.jsx";

const STATUS_BADGE = {
  playable: { text: "Playable", live: false },
  "in-development": { text: "In Development", live: true },
  upcoming: { text: "Upcoming", live: true },
};

/**
 * One "Featured Worlds" card, built from a MongoDB project document.
 * Keeps the original look: tilt + spotlight, badge, W—01 index, design focus box,
 * Download / Trailer / Design Specs buttons, and the expandable details pane
 * with a screenshot gallery that opens in the modal.
 */
export default function ProjectCard({ project, index, indexPrefix = "W" }) {
  const cardRef = useRef(null);
  const [open, setOpen] = useState(false);
  const openMedia = useMediaModal();
  const paneId = useId();
  useTilt(cardRef, { tilt: true });

  const badge = project.badge || STATUS_BADGE[project.status] || STATUS_BADGE["in-development"];
  const hasDetails = project.details?.length > 0 || project.images?.length > 0;
  const number = String(index + 1).padStart(2, "0");

  return (
    <Reveal as="article" className="card tilt" index={index} innerRef={cardRef}>
      <div className="card-glow" aria-hidden="true" />
      <div className="img-container">
        {project.thumbnail ? (
          <img src={project.thumbnail} alt={project.thumbnailAlt || project.title} loading="lazy" />
        ) : (
          <div className="img-placeholder" aria-hidden="true">
            <Icon name="cube" />
          </div>
        )}
        <span className="card-badge">
          {badge.live && <span className="status-dot live" />} {badge.text}
        </span>
        <span className="card-index">
          {indexPrefix}—{number}
        </span>
      </div>

      <div className="card-content">
        {project.category && <p className="game-tag">{project.category}</p>}
        <h3>{project.title}</h3>
        <p className="game-desc">{project.description}</p>

        {project.designFocus && (
          <div className="tech-highlight">
            <strong>Design Focus:</strong> {project.designFocus}
          </div>
        )}

        <div className="card-actions">
          {/* Browser games (Play Online section) open in a new tab */}
          {project.playUrl && (
            <a
              className="btn card-btn primary"
              href={project.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={project.playTitle || undefined}
            >
              <Icon name="play" />
              Play in Browser
            </a>
          )}
          {project.playUrl && project.slug && (
            <Link className="btn card-btn tertiary" to={`/leaderboard/${project.slug}`}>
              <Icon name="trophy" />
              Leaderboard
            </Link>
          )}

          {(project.hasDownload || project.downloadUrl) && (
            <DownloadGate
              className="btn card-btn primary"
              href={api.downloads.gameUrl(project._id)}
              countKey={`game:${project._id}`}
              title={project.downloadTitle || undefined}
              itemName={project.title}
            >
              {project.downloadLabel || "Download"}
            </DownloadGate>
          )}

          {/* Only show the Trailer button once a trailer URL has been added in the admin dashboard */}
          {project.trailerUrl && (
            <button className="btn card-btn secondary" type="button" onClick={() => openMedia({ video: project.trailerUrl })}>
              <Icon name="play" />
              Trailer
            </button>
          )}

          {hasDetails && (
            <button
              className="btn card-btn tertiary"
              type="button"
              aria-expanded={open}
              aria-controls={paneId}
              onClick={() => setOpen((v) => !v)}
            >
              {project.detailsLabel || "Design Specs"}
            </button>
          )}
        </div>

        {hasDetails && (
          <div id={paneId} className={`details-pane${open ? " active" : ""}`}>
            <div>
              {project.details?.length > 0 && (
                <ul>
                  {project.details.map((row) => (
                    <li key={row.label}>
                      <strong>{row.label}</strong>
                      <span>{row.value}</span>
                    </li>
                  ))}
                </ul>
              )}

              {project.images?.length > 0 && (
                <div className="screen-gallery">
                  {project.images.map((image) => (
                    <button
                      key={image.src}
                      type="button"
                      className="screen-thumb"
                      aria-label={`View ${image.caption || "screenshot"}`}
                      tabIndex={open ? 0 : -1}
                      onClick={() => openMedia({ image: image.src, alt: image.caption })}
                    >
                      <img src={image.src} alt={image.caption || ""} loading="lazy" />
                      <span>{image.caption}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Reveal>
  );
}
