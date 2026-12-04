import { useCallback, useEffect, useRef, useState } from "react";
import snapshot from "virtual:api-snapshot";

/* Media-query flags that the original script.js read once at start-up */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const hasFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Returns [ref, inView]. inView turns true the first time the element
 * scrolls into view and then stays true (like the original reveal observer).
 */
export function useInView({ threshold = 0.12, rootMargin = "0px 0px -40px 0px" } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || inView) return undefined;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, rootMargin, inView]);

  return [ref, inView];
}

/**
 * Card spotlight (--mx/--my) and optional 3D tilt (--rx/--ry) that follow the mouse.
 * Same maths as the original script.js.
 */
export function useTilt(ref, { tilt = false } = {}) {
  useEffect(() => {
    const card = ref.current;
    if (!card || !hasFinePointer()) return undefined;
    const doTilt = tilt && !prefersReducedMotion();

    const onMove = (event) => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);
      if (doTilt) {
        card.classList.add("tilting");
        card.style.setProperty("--ry", `${((x / rect.width - 0.5) * 6).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - y / rect.height) * 6).toFixed(2)}deg`);
      }
    };
    const onLeave = () => {
      card.classList.remove("tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    };

    card.addEventListener("mousemove", onMove);
    card.addEventListener("mouseleave", onLeave);
    return () => {
      card.removeEventListener("mousemove", onMove);
      card.removeEventListener("mouseleave", onLeave);
    };
  }, [ref, tilt]);
}

/** Buttons that lean toward the mouse ("magnetic" class in the original site). */
export function useMagnetic() {
  const ref = useRef(null);
  useEffect(() => {
    const button = ref.current;
    if (!button || !hasFinePointer() || prefersReducedMotion()) return undefined;
    const onMove = (event) => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      button.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px)`;
    };
    const onLeave = () => {
      button.style.transform = "";
    };
    button.addEventListener("mousemove", onMove);
    button.addEventListener("mouseleave", onLeave);
    return () => {
      button.removeEventListener("mousemove", onMove);
      button.removeEventListener("mouseleave", onLeave);
    };
  }, []);
  return ref;
}

/** Animates a number from 0 to target (ease-out cubic, 1.6 s) once start is true. */
export function useCountUp(target, start) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }
    let frame;
    const begin = performance.now();
    const duration = 1600;
    const step = (now) => {
      const t = Math.min((now - begin) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, start]);
  return value;
}

const CACHE_PREFIX = "jgr_cache_";

function readCache(key) {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_PREFIX + key));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the page still works, it just waits for the API next time */
  }
}

/**
 * Loads data from an API function. Returns { data, loading, error, reload }.
 * The loader is called again whenever reload() is used.
 * With cacheKey, the page starts from the last copy this browser saw (or the copy baked into the
 * build), so it shows at once even while the API wakes up; the live answer then replaces it.
 */
export function useApiData(loader, { cacheKey, initialData = [] } = {}) {
  const [saved] = useState(() => (cacheKey && (readCache(cacheKey) || snapshot[cacheKey])) || null);
  const hasCopy = useRef(Boolean(saved));
  const [data, setData] = useState(saved || initialData);
  const [loading, setLoading] = useState(!saved);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let active = true;
    if (!hasCopy.current) setLoading(true);
    setError("");
    loaderRef
      .current()
      .then((result) => {
        if (!active) return;
        setData(result);
        hasCopy.current = true;
        if (cacheKey) writeCache(cacheKey, result);
      })
      // Keep showing the saved copy if the API cannot be reached
      .catch((err) => active && !hasCopy.current && setError(err.message || "Could not load data"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [version, cacheKey]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, loading, error, reload };
}
