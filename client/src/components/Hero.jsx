import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { prefersReducedMotion, useCountUp, useInView, useMagnetic } from "../hooks/effects.js";
import { typedRoles } from "../data/siteData.js";
import Icon from "./Icon.jsx";

/* Cyan particle network that drifts away from the cursor (pauses when off-screen). */
function HeroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const host = canvas.parentElement;
    const pointer = { x: -9999, y: -9999 };
    let particles = [];
    let width = 0;
    let height = 0;
    let visible = true;
    let frame;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(Math.floor((width * height) / 14000), 110);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.4,
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120 && dist > 0) {
          p.x += (dx / dist) * 1.2;
          p.y += (dy / dist) * 1.2;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0, 229, 255, 0.7)";
        ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(0, 229, 255, ${0.14 * (1 - d / 120)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    }

    function loop() {
      if (visible) draw();
      frame = requestAnimationFrame(loop);
    }

    const onMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };

    resize();
    window.addEventListener("resize", resize);
    host.addEventListener("mousemove", onMove);
    host.addEventListener("mouseleave", onLeave);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(canvas);

    if (prefersReducedMotion()) draw();
    else loop();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      host.removeEventListener("mousemove", onMove);
      host.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return <canvas id="hero-canvas" ref={canvasRef} aria-hidden="true" />;
}

/* Types and deletes the role names: "Level Designer", "World Builder", ... */
function TypedRole() {
  const [text, setText] = useState(typedRoles[0]);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let roleIndex = 0;
    let charIndex = typedRoles[0].length;
    let deleting = true;
    let timer;

    const type = () => {
      const word = typedRoles[roleIndex];
      charIndex += deleting ? -1 : 1;
      setText(word.slice(0, charIndex));
      let delay = deleting ? 45 : 90;
      if (!deleting && charIndex === word.length) {
        deleting = true;
        delay = 2200;
      } else if (deleting && charIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % typedRoles.length;
        delay = 400;
      }
      timer = setTimeout(type, delay);
    };
    timer = setTimeout(type, 2600);
    return () => clearTimeout(timer);
  }, []);

  return <span id="typed-role">{text}</span>;
}

/* 24-hour HUD clock in the top-right corner */
function HudClock() {
  const [time, setTime] = useState(() => new Date().toLocaleTimeString([], { hour12: false }));
  useEffect(() => {
    const id = setInterval(() => setTime(new Date().toLocaleTimeString([], { hour12: false })), 1000);
    return () => clearInterval(id);
  }, []);
  return <span id="hud-time">{time}</span>;
}

function Stat({ value, label }) {
  const [ref, inView] = useInView({ threshold: 0.5, rootMargin: "0px" });
  const shown = useCountUp(value, inView);
  return (
    <div className="stat" ref={ref}>
      <span className="stat-num">{shown}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

/** Hero banner. Stats are calculated from real data (projects in MongoDB + 3D asset list). */
export default function Hero({ featuredCount, assetCount, upcomingCount }) {
  const exploreRef = useMagnetic();
  const assetsRef = useMagnetic();

  return (
    <section className="hero" id="home">
      <HeroCanvas />
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-vignette" aria-hidden="true" />

      <div className="hud hud-tl" aria-hidden="true">
        SYS.ONLINE
        <br />
        LVL_DESIGN.v2
      </div>
      <div className="hud hud-tr" aria-hidden="true">
        <HudClock />
        <br />
        SECTOR 01
      </div>

      <div className="hero-content">
        <p className="eyebrow">
          <span className="status-dot" /> Independent Game Studio
        </p>

        <h1 className="glitch hero-title" data-text="JGR">
          JGR
        </h1>

        <p className="hero-role">
          <span className="role-prefix">&gt;</span>
          <TypedRole />
          <span className="caret">_</span>
        </p>

        <p className="hero-desc">
          An independent studio crafting atmospheric horror worlds through tense level design, pacing, and
          environmental storytelling.
        </p>

        <div className="hero-buttons">
          <Link to="/#games" className="btn primary magnetic" ref={exploreRef}>
            <span>Explore Worlds</span>
            <Icon name="arrow" />
          </Link>
          <Link to="/#play" className="btn secondary magnetic">
            <span>Play Online</span>
          </Link>
          <Link to="/assets" className="btn secondary magnetic" ref={assetsRef}>
            <span>View 3D Assets</span>
          </Link>
        </div>

        <div className="hero-stats">
          <Stat value={featuredCount} label="Featured Worlds" />
          <Stat value={assetCount} label="Original 3D Assets" />
          <Stat value={upcomingCount} label="In Blockout" />
        </div>
      </div>

      <Link to="/#skills" className="scroll-indicator" aria-label="Scroll down">
        <span className="mouse">
          <span className="wheel" />
        </span>
        <span className="scroll-text">SCROLL</span>
      </Link>
    </section>
  );
}
