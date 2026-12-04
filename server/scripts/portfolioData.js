/*
 * Starting content for the database.
 * Projects and contact details are copied from the original JGR Studios site
 * (index.html of Jude-Anandaraj.github.io). Education comes from Jude's own
 * Assignment 1/2 portfolio (siteContent.js), because the JGR site has no education section.
 */

export const projects = [
  {
    slug: "escape-room",
    title: "No Way Out",
    category: "Horror Escape Room",
    status: "playable",
    description:
      "An intricate puzzle sandbox structured around tight choke points, hidden sightlines, and deliberate tension building through geometry.",
    designFocus:
      "Built using blockout-to-final workflows. Player guidance is created through lighting, environmental cues, and level geometry.",
    role: "Solo Level Designer & World Builder",
    tools: ["Unity", "ProBuilder", "Polybrush"],
    thumbnail: "/NoWayOut.png",
    thumbnailAlt: "No Way Out key art",
    images: [],
    detailsLabel: "Design Specs",
    details: [
      { label: "Tools", value: "Unity, ProBuilder, Polybrush" },
      { label: "Focus", value: "Spatial puzzles and environmental guidance" },
      { label: "Role", value: "Solo Level Designer & World Builder" },
    ],
    downloadUrl:
      "https://github.com/Jude-Anandaraj/Jude-Anandaraj.github.io/releases/download/no-way-out-v1.0/NoWayOut-Setup.exe",
    downloadLabel: "Download for Windows",
    downloadTitle: "Windows installer (563 MB)",
    trailerUrl: "",
    displayOrder: 1,
  },
  {
    slug: "jgr-justice-guardians-reborn",
    title: "JGR: Justice Guardians Reborn",
    category: "Hero Collector · Team Strategy · Fan Project",
    status: "in-development",
    description:
      "A non-commercial DC fan project: a hero-collection strategy game built around 3-hero squads. The center hero leads the team, and faction, relationship and trio synergies reward smart roster building.",
    designFocus:
      "Systems design and UI. Team Bonuses that support, not replace, hero level, skills and gear, plus 7 Ultimate Power Cores that boost one skill in battle.",
    role: "",
    tools: [],
    thumbnail: "/images/jgr-loading.jpg",
    thumbnailAlt: "DC: Justice Guardians Reborn loading screen",
    images: [
      { src: "/images/jgr-home.jpg", caption: "HQ Screen" },
      { src: "/images/jgr-roster.jpg", caption: "Team Roster" },
      { src: "/images/jgr-loading.jpg", caption: "Loading" },
    ],
    detailsLabel: "Game Systems",
    details: [
      { label: "Squad", value: "3 heroes. Center slot is the Leader with a unique Leader Ability" },
      { label: "Bonuses", value: "Faction, relationship, trio, family, rival and legendary team bonuses" },
      { label: "Cores", value: "WayneTech, Kryptonian, Amazonian, Speed Force, Lantern, Atlantean, Apokolips" },
      { label: "Also", value: "Lantern Rings & Spectrum Gems, Tactical Ops, Patrol Zones, Store" },
    ],
    downloadUrl: "",
    trailerUrl: "",
    displayOrder: 2,
  },
  {
    slug: "project-eclipse",
    title: "Project Eclipse",
    category: "Work in progress",
    status: "upcoming",
    description:
      "A non-linear psychological horror layout exploring open-ended architectural dread and modular asset integration.",
    designFocus: "",
    role: "",
    tools: [],
    thumbnail: "",
    images: [],
    details: [],
    progress: 15,
    phases: ["Concept", "Blockout", "Lighting", "Polish"],
    currentPhase: "Blockout",
    displayOrder: 3,
  },
];

export const qualifications = [
  {
    institution: "Centennial College",
    program: "Game Programming (Co-op)",
    credential: "Ontario College Advanced Diploma",
    location: "Toronto, ON",
    startDate: "January 2026",
    endDate: "December 2028",
    status: "In progress",
    description:
      "Institutional GPA 4.31 / 4.37. Course work in Unity, C#, 3D assets, programming, SQL, and testing.",
    courses: [
      "C# Programming",
      "2D Games with Unity and C#",
      "Assets for Game Developers",
      "Programming I",
      "Database Concepts (SQL)",
      "Testing and QA",
    ],
    displayOrder: 1,
  },
  {
    institution: "Centennial College",
    program: "Employment Preparation (COOP 321)",
    credential: "Professional preparation",
    location: "Toronto, ON",
    startDate: "Fall 2026",
    endDate: "Winter 2027",
    status: "In progress",
    description: "Preparation for a Winter 2027 co-op term.",
    courses: [],
    displayOrder: 2,
  },
];

export const contacts = [
  {
    label: "Email",
    type: "email",
    value: "gerryn.017@gmail.com",
    url: "mailto:gerryn.017@gmail.com",
    isPrimary: true,
    displayOrder: 1,
  },
  {
    label: "GitHub",
    type: "social",
    value: "github.com/Jude-Anandaraj",
    url: "https://github.com/Jude-Anandaraj",
    isPrimary: false,
    displayOrder: 2,
  },
];
