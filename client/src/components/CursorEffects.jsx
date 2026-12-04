import { useEffect, useRef } from "react";
import { hasFinePointer, prefersReducedMotion } from "../hooks/effects.js";

/*
 * Custom cursor dot + ring + flashlight glow, and the page scroll-progress bar.
 * Positions are updated directly on the elements inside requestAnimationFrame
 * (React state would re-render 60 times a second).
 */
export function ScrollProgress() {
  const ref = useRef(null);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return <div className="scroll-progress" ref={ref} />;
}

export default function CursorEffects() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const lightRef = useRef(null);
  const enabled = hasFinePointer() && !prefersReducedMotion();

  useEffect(() => {
    if (!enabled) return undefined;
    const body = document.body;
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let frame;

    const onMove = (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      body.classList.add("has-cursor");
    };
    const onOut = (event) => {
      if (!event.relatedTarget) body.classList.remove("has-cursor");
    };
    const onBlur = () => body.classList.remove("has-cursor");
    const onOver = (event) => {
      const interactive = event.target.closest?.("a, button, .card, .asset-card, model-viewer, input, select, textarea, label");
      body.classList.toggle("cursor-hover", Boolean(interactive));
    };

    const follow = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (dotRef.current) dotRef.current.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
      if (ringRef.current) ringRef.current.style.transform = `translate(${ringX}px, ${ringY}px)`;
      if (lightRef.current) lightRef.current.style.transform = `translate(${ringX}px, ${ringY}px)`;
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseout", onOut);
    document.addEventListener("mouseover", onOver);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("mouseover", onOver);
      window.removeEventListener("blur", onBlur);
      body.classList.remove("has-cursor", "cursor-hover");
    };
  }, [enabled]);

  return (
    <>
      <div className="cursor-dot" ref={dotRef} aria-hidden="true" />
      <div className="cursor-ring" ref={ringRef} aria-hidden="true" />
      {enabled && <div className="flashlight" ref={lightRef} aria-hidden="true" />}
    </>
  );
}
