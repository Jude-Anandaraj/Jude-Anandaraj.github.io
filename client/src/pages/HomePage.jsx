import Hero from "../components/Hero.jsx";
import DesignCore, { Marquee } from "../components/DesignCore.jsx";
import { EducationSection, FeaturedProjects, PlayOnlineSection, UpcomingSection } from "../components/Sections.jsx";
import ContactSection from "../components/ContactSection.jsx";
import api from "../api/api.js";
import { useApiData } from "../hooks/effects.js";
import { assets } from "../data/assets.js";
import { browserGames } from "../data/siteData.js";

/** The original single-page JGR Studios site, now fed by the Express/MongoDB API. */
export default function HomePage() {
  const projects = useApiData(api.projects.list, { cacheKey: "projects" });
  const qualifications = useApiData(api.qualifications.list, { cacheKey: "qualifications" });
  const contacts = useApiData(api.contacts.list, { cacheKey: "contacts" });

  // Featured Worlds stat counts the project cards plus the browser games
  const featuredCount = projects.data.filter((p) => p.status !== "upcoming").length + browserGames.length;
  const upcomingCount = projects.data.filter((p) => p.status === "upcoming").length;

  return (
    <main>
      <Hero featuredCount={featuredCount} assetCount={assets.filter((a) => !a.credit).length} upcomingCount={upcomingCount} />
      <Marquee />
      <DesignCore />
      <FeaturedProjects
        projects={projects.data}
        loading={projects.loading}
        error={projects.error}
        onRetry={projects.reload}
      />
      <PlayOnlineSection />
      <UpcomingSection
        projects={projects.data}
        loading={projects.loading}
        error={projects.error}
        onRetry={projects.reload}
      />
      <EducationSection
        qualifications={qualifications.data}
        loading={qualifications.loading}
        error={qualifications.error}
        onRetry={qualifications.reload}
      />
      <ContactSection contacts={contacts.data} loading={contacts.loading} error={contacts.error} />
    </main>
  );
}
