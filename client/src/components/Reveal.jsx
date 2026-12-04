import { useInView } from "../hooks/effects.js";

/**
 * Element that fades/slides in when it scrolls into view (".reveal" -> ".reveal in-view").
 * index staggers siblings by 70 ms, like the original site.
 */
export default function Reveal({ as: Tag = "div", className = "", index = 0, style, innerRef, children, ...rest }) {
  const [ref, inView] = useInView();
  // Share the element with the in-view observer and with an optional outside ref (e.g. tilt)
  const setRefs = (el) => {
    ref.current = el;
    if (innerRef) innerRef.current = el;
  };
  return (
    <Tag
      ref={setRefs}
      className={`${className} reveal${inView ? " in-view" : ""}`.trim()}
      style={{ "--delay": `${index * 70}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Title whose words slide up one by one (replaces the DOM word-splitting in script.js). */
export function SplitTitle({ as: Tag = "h2", className = "section-title", text }) {
  const [ref, inView] = useInView();
  const words = String(text).trim().split(/\s+/);
  return (
    <Tag ref={ref} className={`${className} reveal-title${inView ? " in-view" : ""}`} aria-label={text}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="split-word" style={{ "--i": i }} aria-hidden="true">
            <span>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

/** "01 // Design Core / Design Profile" heading used by every home section. */
export function SectionHead({ index, label, title }) {
  return (
    <div className="section-head">
      <span className="section-index">{index}</span>
      <div>
        <p className="section-label">// {label}</p>
        <SplitTitle text={title} />
      </div>
    </div>
  );
}
