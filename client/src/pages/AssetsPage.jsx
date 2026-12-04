import { useEffect, useRef, useState } from "react";
import Reveal from "../components/Reveal.jsx";
import Icon from "../components/Icon.jsx";
import { assetSections, assets } from "../data/assets.js";
import { useTilt } from "../hooks/effects.js";
import api from "../api/api.js";
import DownloadGate from "../components/DownloadGate.jsx";

const FILTERS = ["all", ...assetSections.map((s) => s.id)];

function AssetCard({ asset, number, index, forceShow }) {
  const ref = useRef(null);
  useTilt(ref);
  const spin = asset.viewer.spin
    ? { "auto-rotate-delay": "0", "rotation-per-second": "18deg", "camera-orbit": "90deg 78deg auto" }
    : {};

  return (
    <Reveal
      as="article"
      className={`asset-card${forceShow ? " in-view" : ""}`}
      data-category={asset.category}
      index={index % 4}
      innerRef={ref}
    >
      <div className="asset-image">
        {/* <model-viewer> is a web component loaded in index.html; React passes these as attributes */}
        <model-viewer
          src={asset.file}
          alt={`3D ${asset.name}`}
          camera-controls=""
          auto-rotate=""
          shadow-intensity="1"
          exposure={asset.viewer.exposure}
          environment-image="neutral"
          loading="lazy"
          {...spin}
        />
        <span className="asset-number">{number}</span>
        <span className="asset-format">{asset.format}</span>
      </div>

      <div className="asset-content">
        <h3>{asset.name}</h3>
        <p>{asset.text}</p>
        {asset.credit && (
          <p className="asset-credit">
            Model by{" "}
            {asset.credit.url ? (
              <a href={asset.credit.url} target="_blank" rel="noopener noreferrer">
                {asset.credit.author}
              </a>
            ) : (
              asset.credit.author
            )}{" "}
            ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
              CC BY 4.0
            </a>
            {asset.credit.note ? ` · ${asset.credit.note}` : ""}
          </p>
        )}
        <div className="asset-tags">
          {asset.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <DownloadGate
          className="download-btn"
          href={api.downloads.modelUrl(asset.file, asset.name)}
          countKey={`model:${asset.file.replace(/^\/?assets\//, "")}`}
          itemName={asset.name}
        >
          DOWNLOAD
        </DownloadGate>
      </div>
    </Reveal>
  );
}

/** 3D Assets page (was assets.html): filter bar, 5 categories with counts, empty states, licence panel */
export default function AssetsPage() {
  const [filter, setFilter] = useState("all");
  const [filtered, setFiltered] = useState(false);

  useEffect(() => {
    document.title = "3D Assets | JGR Studios";
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, []);

  let counter = 0;

  return (
    <>
      <header className="assets-hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="assets-hero-content">
          <p className="eyebrow">
            <span className="status-dot" /> Asset Library
          </p>
          <h1 className="glitch" data-text="3D ASSETS">
            3D <span>ASSETS</span>
          </h1>
          <p>
            Game-ready 3D assets for games, environments, and interactive experiences: original JGR Studios models plus
            licensed models from credited artists.
          </p>
          <p className="assets-hint">
            <Icon name="mouse" />
            Drag any model to rotate · Scroll to zoom
          </p>
        </div>
      </header>

      <section className="asset-filters" aria-label="Filter assets">
        <div className="filter-bar" role="toolbar">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`filter-btn${filter === f ? " active" : ""}`}
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setFiltered(true);
              }}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      <main className="asset-library">
        {assetSections.map((section) => {
          const items = assets.filter((a) => a.category === section.id);
          const hidden = filter !== "all" && filter !== section.id;
          return (
            <section
              key={section.id}
              className={`asset-section${hidden ? " is-filtered" : ""}`}
              data-section={section.id}
            >
              <div className="section-heading">
                <span>{section.num}</span>
                <div>
                  <h2>
                    {section.title}
                    <span className="section-count">[{String(items.length).padStart(2, "0")}]</span>
                  </h2>
                  <p>{section.text}</p>
                </div>
              </div>
              <div className="asset-grid">
                {items.length === 0 ? (
                  <div className="asset-empty">
                    <Icon name="cube" />
                    New assets in production
                  </div>
                ) : (
                  items.map((asset, i) => {
                    counter += 1;
                    return (
                      <AssetCard
                        key={asset.file}
                        asset={asset}
                        index={i}
                        number={String(counter).padStart(2, "0")}
                        forceShow={filtered && !hidden}
                      />
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </main>

      <section className="asset-license">
        <Reveal className="license-panel">
          <p className="section-label">// Asset Information</p>
          <h2>USAGE &amp; LICENSE</h2>
          <p>
            Assets without a credit line are created by JGR Studios. Models marked &quot;Model by&quot; are the work of
            other artists, shared under Creative Commons Attribution 4.0 (CC BY 4.0) and prepared by JGR Studios for game
            use. If you use one of those, credit its original author. Please check the individual asset information before
            using any asset in personal or commercial projects.
          </p>
        </Reveal>
      </section>
    </>
  );
}
