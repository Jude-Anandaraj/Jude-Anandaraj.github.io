import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/*
 * The trailer / screenshot modal from the original site, as React state.
 * Any component can call openMedia({ video }) or openMedia({ image, alt }).
 * With no video URL it shows the original "Trailer coming soon" screen.
 */
const MediaModalContext = createContext(() => {});

export function useMediaModal() {
  return useContext(MediaModalContext);
}

export function MediaModalProvider({ children }) {
  const [media, setMedia] = useState(null); // { video, image, alt }
  const [open, setOpen] = useState(false);

  const openMedia = useCallback((next) => {
    setMedia(next);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  // Escape closes; page scroll is locked while open
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close]);

  // Unload the iframe after the closing animation so the video stops
  useEffect(() => {
    if (open) return undefined;
    const timer = setTimeout(() => setMedia(null), 400);
    return () => clearTimeout(timer);
  }, [open]);

  const value = useMemo(() => openMedia, [openMedia]);
  const showImage = Boolean(media?.image);
  const showVideo = !showImage && Boolean(media?.video);

  return (
    <MediaModalContext.Provider value={value}>
      {children}
      <div
        className={`modal${open ? " open" : ""}`}
        aria-hidden={!open}
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className="modal-content" role="dialog" aria-modal="true" aria-label={showImage ? "Screenshot" : "Trailer"}>
          <button className="close-modal-btn" aria-label="Close" onClick={close} tabIndex={open ? 0 : -1}>
            ×
          </button>
          {showVideo && <iframe src={media.video} title="Trailer" allow="autoplay; fullscreen" allowFullScreen />}
          {showImage && <img className="modal-image" src={media.image} alt={media.alt || ""} />}
          {!showImage && !showVideo && (
            <div className="modal-empty">
              <p className="section-label">// Signal not found</p>
              <h3>Trailer coming soon</h3>
              <p>This trailer is still in production. Check back later.</p>
            </div>
          )}
        </div>
      </div>
    </MediaModalContext.Provider>
  );
}
