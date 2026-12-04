import { useEffect, useState } from "react";

/*
 * The "INITIALIZING WORLD" intro loader from the original site.
 * Shown once per browser session (sessionStorage "jgr-visited").
 */
function alreadyVisited() {
  return document.documentElement.classList.contains("skip-loader");
}

export default function LoadingScreen() {
  const [skip] = useState(alreadyVisited);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(skip);
  const [removed, setRemoved] = useState(skip);

  useEffect(() => {
    try {
      sessionStorage.setItem("jgr-visited", "1");
    } catch {
      /* private mode */
    }
    if (skip) return undefined;

    document.body.classList.add("loading");
    const tick = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 18, 92));
    }, 120);

    let finished = false;
    const timers = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(tick);
      setProgress(100);
      timers.push(
        setTimeout(() => {
          setDone(true);
          document.body.classList.remove("loading");
        }, 300),
      );
      // Remove it from the page after the fade-out
      timers.push(setTimeout(() => setRemoved(true), 1000));
    };

    if (document.readyState === "complete") timers.push(setTimeout(finish, 900));
    else window.addEventListener("load", finish);
    // Never trap the visitor behind the loader if an asset hangs
    timers.push(setTimeout(finish, 4000));

    return () => {
      clearInterval(tick);
      timers.forEach(clearTimeout);
      window.removeEventListener("load", finish);
      document.body.classList.remove("loading");
    };
  }, [skip]);

  if (removed) return null;

  return (
    <div id="loader" className={done ? "done" : ""} aria-hidden={done}>
      <div className="loader-inner">
        <h1 className="glitch" data-text="JGR">
          JGR
        </h1>
        <div className="loader-bar">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="loader-text">
          INITIALIZING WORLD <span>{Math.floor(progress)}</span>%
        </p>
      </div>
    </div>
  );
}
