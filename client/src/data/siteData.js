/*
 * Static JGR Studios content copied from the original index.html.
 * (Projects, education and contact details come from MongoDB instead.)
 */

export const typedRoles = ["Atmospheric Horror", "Level Design", "World Building", "3D Assets"];

export const marqueeItems = [
  "Unity",
  "ProBuilder",
  "Blender",
  "Polybrush",
  "Visual Scripting",
  "Greyboxing",
  "Atmospheric Lighting",
  "Environmental Storytelling",
];

export const processSteps = [
  { num: "01", title: "Concept", text: "Define the emotion, the player's goal, and the space's story." },
  { num: "02", title: "Greybox", text: "Block out layout, choke points, and sightlines." },
  { num: "03", title: "Iterate", text: "Tune pacing, puzzle flow, and player guidance." },
  { num: "04", title: "Atmosphere", text: "Add lighting, set dressing, and final assets." },
];

// SVG inner markup for each skill icon (same paths as the original site)
export const skills = [
  {
    label: "Level Layout & Greyboxing",
    icon: [
      ["rect", { x: 3, y: 3, width: 7, height: 7 }],
      ["rect", { x: 14, y: 3, width: 7, height: 7 }],
      ["rect", { x: 3, y: 14, width: 7, height: 7 }],
      ["rect", { x: 14, y: 14, width: 7, height: 7 }],
    ],
  },
  { label: "Unity / ProBuilder", icon: [["path", { d: "M12 2l9 5v10l-9 5-9-5V7z" }], ["path", { d: "M12 22V12M21 7l-9 5-9-5" }]] },
  {
    label: "Environmental Storytelling",
    icon: [["path", { d: "M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" }], ["path", { d: "M8 7h6M8 11h6" }]],
  },
  {
    label: "Visual Scripting",
    icon: [
      ["circle", { cx: 5, cy: 6, r: 2 }],
      ["circle", { cx: 19, cy: 6, r: 2 }],
      ["circle", { cx: 12, cy: 18, r: 2 }],
      ["path", { d: "M7 6h10M6 8l5 8M18 8l-5 8" }],
    ],
  },
  { label: "Atmospheric Lighting", icon: [["path", { d: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" }]] },
  { label: "Pacing & Tension Design", icon: [["path", { d: "M3 12h4l3-8 4 16 3-8h4" }]] },
  {
    label: "Blender",
    icon: [["circle", { cx: 14, cy: 13, r: 6 }], ["circle", { cx: 14, cy: 13, r: 2 }], ["path", { d: "M3 8l7 2M6 4l6 4" }]],
  },
  { label: "3D Asset Creation", icon: [["path", { d: "M12 3l8 4.5v9L12 21l-8-4.5v-9z" }], ["path", { d: "M12 12l8-4.5M12 12v9M12 12L4 7.5" }]] },
];
