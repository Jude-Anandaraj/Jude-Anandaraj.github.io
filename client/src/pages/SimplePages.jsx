import { useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api/api.js";
import { useApiData } from "../hooks/effects.js";
import { EducationSection, FeaturedProjects, UpcomingSection } from "../components/Sections.jsx";
import ContactSection from "../components/ContactSection.jsx";

/* Small banner used at the top of the stand-alone pages */
function PageHero({ eyebrow, title, accent, text }) {
  return (
    <header className="page-hero">
      <div className="hero-grid" aria-hidden="true" />
      <div className="page-hero-content">
        <p className="eyebrow">
          <span className="status-dot" /> {eyebrow}
        </p>
        <h1 className="glitch" data-text={`${title} ${accent}`.trim()}>
          {title} <span>{accent}</span>
        </h1>
        {text && <p>{text}</p>}
      </div>
    </header>
  );
}

function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | JGR Studios`;
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, [title]);
}

/** /projects - all projects from MongoDB */
export function ProjectsPage() {
  usePageTitle("Projects");
  const projects = useApiData(api.projects.list);
  return (
    <main>
      <PageHero eyebrow="Project Archive" title="FEATURED" accent="WORLDS" text="Every world, prototype and blockout, loaded live from the database." />
      <FeaturedProjects projects={projects.data} loading={projects.loading} error={projects.error} onRetry={projects.reload} index="01" />
      <UpcomingSection projects={projects.data} loading={projects.loading} error={projects.error} onRetry={projects.reload} index="02" />
    </main>
  );
}

/** /education - qualifications from MongoDB */
export function EducationPage() {
  usePageTitle("Education");
  const qualifications = useApiData(api.qualifications.list);
  return (
    <main>
      <PageHero eyebrow="Training Log" title="EDU" accent="CATION" text="Programs, credentials and courses behind the work." />
      <EducationSection
        qualifications={qualifications.data}
        loading={qualifications.loading}
        error={qualifications.error}
        onRetry={qualifications.reload}
        index="01"
      />
    </main>
  );
}

/** /contact - contact channels + inquiry form */
export function ContactPage() {
  usePageTitle("Contact");
  const contacts = useApiData(api.contacts.list);
  return (
    <main className="contact-page">
      <ContactSection contacts={contacts.data} loading={contacts.loading} error={contacts.error} />
    </main>
  );
}

/** Any unknown URL */
export function NotFoundPage() {
  usePageTitle("Not Found");
  return (
    <main className="page-shell">
      <div className="state-panel not-found">
        <p className="section-label">// Error 404 · Sector not found</p>
        <h1 className="glitch" data-text="404">
          404
        </h1>
        <h2>This area hasn&apos;t been built yet.</h2>
        <p>The page you are looking for is outside the playable map.</p>
        <div className="hero-buttons">
          <Link to="/" className="btn primary">
            Return to base
          </Link>
          <Link to="/assets" className="btn secondary">
            View 3D Assets
          </Link>
        </div>
      </div>
    </main>
  );
}
