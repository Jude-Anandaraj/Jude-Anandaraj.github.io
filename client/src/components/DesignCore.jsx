import { createElement, useRef } from "react";
import Reveal, { SectionHead } from "./Reveal.jsx";
import { marqueeItems, processSteps, skills } from "../data/siteData.js";
import { useTilt } from "../hooks/effects.js";

/* Scrolling tools strip (list repeated twice for a seamless loop). */
export function Marquee() {
  const items = [...marqueeItems, ...marqueeItems];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {items.map((item, i) => (
          <span key={`${item}-${i}`} style={{ display: "contents" }}>
            <span>{item}</span>
            <i>✦</i>
          </span>
        ))}
      </div>
    </div>
  );
}

function SkillTag({ skill, index }) {
  const ref = useRef(null);
  useTilt(ref);
  return (
    <Reveal className="skill-tag" index={index} innerRef={ref}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {skill.icon.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
      </svg>
      <span>{skill.label}</span>
    </Reveal>
  );
}

/** 01 // Design Core */
export default function DesignCore() {
  return (
    <section id="skills" className="section">
      <SectionHead index="01" label="Design Core" title="Design Profile" />

      <div className="about-layout">
        <Reveal className="about-text">
          <p className="about-lead">
            I construct immersive 3D spaces designed to manipulate <span className="highlight">player emotion</span>,{" "}
            <span className="highlight">tension</span>, and <span className="highlight">pacing</span>.
          </p>
          <p className="about-p">
            My focus is on architectural layout, sightlines, puzzle flows, and environmental storytelling.
          </p>

          <ol className="process">
            {processSteps.map((step) => (
              <li key={step.num}>
                <span className="process-num">{step.num}</span>
                <div>
                  <h4>{step.title}</h4>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="skills-grid">
          {skills.map((skill, i) => (
            <SkillTag key={skill.label} skill={skill} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
