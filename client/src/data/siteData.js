/*
 * Static JGR Studios content copied from the original index.html.
 * (Projects, education and contact details come from MongoDB instead.)
 */

/* Clean addresses that open the home page at a section: /games -> #games, and so on */
export const sectionRoutes = {
  "/skills": "skills",
  "/games": "games",
  "/upcoming": "upcoming",
  "/education": "education",
  "/contact": "contact",
};

export const typedRoles =["Atmospheric Horror", "Level Design", "World Building", "3D Assets"];

/* Play Online section: games that run in the browser (files in public/games/) */
export const browserGames = [
  {
    slug: "hush",
    title: "Hush",
    category: "Echolocation · Stealth · Unity 6",
    badge: { text: "Play Now", live: true },
    description:
      "A lantern fish in a pitch-dark trench. Every sonar ping lights the rocks, pearls and eels for a moment, but the blind eels hear it too and swim toward the sound.",
    designFocus:
      "One mechanic with a trade-off: seeing costs safety. A custom sonar shader sweeps light across the seabed, and levels, creatures and sounds are all generated in code.",
    thumbnail: "/images/hush-cover.jpg",
    thumbnailAlt: "Hush: a lantern fish lights a dark trench with a sonar ring while a blind red eel coils nearby",
    playUrl: "/games/hush/",
    playTitle: "Plays in the browser on desktop and mobile (about 16 MB)",
    detailsLabel: "Design Specs",
    details: [
      { label: "Tools", value: "Unity 6, URP, C#, HLSL shaders" },
      { label: "Focus", value: "Sound as sight, risk and reward, procedural levels" },
      { label: "Controls", value: "Mouse or WASD to swim, hold to charge a ping. Touch on phones" },
    ],
    // Shown on the /play page spotlight
    stats: [
      { label: "Download", value: "About 16 MB" },
      { label: "Engine", value: "Unity 6 · URP" },
      { label: "Runs on", value: "Desktop · Mobile" },
    ],
    howTo: [
      { title: "Ping to see", text: "It is pitch dark. Hold to charge a ping and release it to light up rocks, pearls and eels for a moment." },
      { title: "Gather the pearls", text: "Collect every pearl on the level. Taking the last one opens a vent: swim in to dive deeper." },
      { title: "Stay quiet", text: "Eels are blind but hear every ping and swim toward the sound. Bigger pings reach further, and so do the eels." },
    ],
    controls: [
      { action: "Swim", keys: ["W", "A", "S", "D", "or", "Arrows"] },
      { action: "Charge a ping", keys: ["Space", "or", "Right mouse"] },
      { action: "Pause", keys: ["P", "or", "Esc"] },
      { action: "Sound on or off", keys: ["M"] },
    ],
    touchNote: "On phones: drag anywhere to swim and hold the Ping button to charge.",
  },
  {
    slug: "twinlight",
    title: "Twinlight",
    featured: true, // shown in the /play page spotlight
    category: "Colour-switch Platformer · Unity 6",
    badge: { text: "Play Now", live: true },
    description:
      "A lantern robot in a world where only one colour is solid at a time. Switch between teal and coral to make walls vanish and bridges appear, across four worlds and an Endless mode.",
    designFocus:
      "One switch changes the whole level. Four hand-built worlds, each checked by a bot that plays them with the game's own movement code, then Endless stages generated from tested pieces. Art, sound and music are all made in code.",
    thumbnail: "/images/twinlight-cover.jpg",
    thumbnailAlt: "Twinlight: a small robot stands between a solid teal wall and a faded coral wall under a night sky with an aurora",
    playUrl: "/games/twinlight/",
    playTitle: "Plays in the browser on desktop and mobile (about 17 MB)",
    detailsLabel: "Design Specs",
    details: [
      { label: "Tools", value: "Unity 6, URP, C#, HLSL shaders" },
      { label: "Focus", value: "Colour switching, precise platforming, procedural levels" },
      { label: "Controls", value: "A and D to move, Space to jump, Shift to switch colour. Touch on phones" },
    ],
    // Shown on the /play page spotlight
    stats: [
      { label: "Download", value: "About 17 MB" },
      { label: "Engine", value: "Unity 6 · URP" },
      { label: "Runs on", value: "Desktop · Mobile" },
    ],
    howTo: [
      { title: "Switch colour", text: "Teal and coral blocks take turns. Only the lit colour is solid; the other is an outline you can pass through." },
      { title: "Find the shards", text: "Reach the beacon at the end of each world. Three star shards hide in every world: find them all within par time for an S rank." },
      { title: "Go endless", text: "Clear all four worlds to open Endless: new stages that never run out, a little harder each time. Your hearts carry over." },
    ],
    controls: [
      { action: "Move", keys: ["A", "D", "or", "Arrows"] },
      { action: "Jump (hold for higher)", keys: ["Space", "or", "W"] },
      { action: "Switch colour", keys: ["Shift", "or", "X"] },
      { action: "Pause", keys: ["Esc", "or", "P"] },
      { action: "Sound on or off", keys: ["M"] },
    ],
    touchNote: "On phones: arrows at the bottom left, jump and switch at the bottom right.",
  },
  {
    slug: "heatsink",
    title: "Heatsink",
    category: "First-person Arena Shooter · Unity 6",
    badge: { text: "Play Now", live: true },
    description:
      "A neon arena shooter where the gun has no ammo: it runs on heat. Vent while the needle is in the band for a perfect cool-down and a shockwave, survive waves of drones and bosses, or duel a bot or a friend online.",
    designFocus:
      "One risk-and-reward loop drives everything: fire until the gun is hot, then time the vent. Survival mode with upgrades and bosses, and a 1 v 1 duel against a bot or another player through a small WebSocket relay on this site's server. Models, shaders, sound and music are all made in code.",
    thumbnail: "/images/heatsink-cover.jpg",
    thumbnailAlt: "Heatsink: a glowing rifle in a dark round arena with banded pillars and a drone glowing violet in the distance",
    playUrl: "/games/heatsink/",
    playTitle: "Plays in the browser on desktop, with a keyboard and mouse (about 17 MB)",
    detailsLabel: "Design Specs",
    details: [
      { label: "Tools", value: "Unity 6, URP, C#, HLSL shaders, Node.js WebSocket relay" },
      { label: "Focus", value: "Heat and venting, wave survival, online 1 v 1 duels" },
      { label: "Controls", value: "WASD to move, mouse to aim, click to fire, R or right-click to vent" },
    ],
    stats: [
      { label: "Download", value: "About 17 MB" },
      { label: "Engine", value: "Unity 6 · URP" },
      { label: "Runs on", value: "Desktop · Keyboard & mouse" },
    ],
    howTo: [
      { title: "Heat, not ammo", text: "Every shot heats the gun. Push it to 100% and it overheats and locks while it cools." },
      { title: "Vent in the band", text: "Vent while the needle is inside the band for a perfect vent: the gun cools at once and a shockwave hits every drone near you." },
      { title: "Survive or duel", text: "Survival brings waves of drones, upgrades and a boss every fifth wave. Versus is first to 10 against a bot or a friend with a room code." },
    ],
    controls: [
      { action: "Move", keys: ["W", "A", "S", "D"] },
      { action: "Aim and fire", keys: ["Mouse", "Click"] },
      { action: "Vent", keys: ["R", "or", "Right-click"] },
      { action: "Jump", keys: ["Space"] },
      { action: "Dash", keys: ["Shift"] },
      { action: "Pause", keys: ["Esc", "or", "P"] },
    ],
    touchNote: "Needs a keyboard and mouse: it does not run on phones.",
  },
  {
    slug: "ironyard",
    title: "Ironyard",
    category: "4 v 4 First-person Shooter · Unity 6",
    badge: { text: "Play Now", live: true },
    description:
      "Two squads of four fight across a container port, first to 40 kills. Pick from four guns with red-dot sights or a scoped rifle, throw grenades, and race for the supply drops that every seven kills bring in. Play against bots, or with up to seven friends online.",
    designFocus:
      "A full team shooter built in code: bots that hold their range, flank and throw grenades, supply drops that turn a match, and online rooms of up to eight through a WebSocket relay on this site's server, where friends can split into both teams or team up against bots. Checked over 100 bot-played matches. Soldiers, guns, shaders, sound and music are all made in code.",
    thumbnail: "/images/ironyard-cover.jpg",
    thumbnailAlt: "Ironyard: three low-poly soldiers, one orange and two blue, running with rifles between grey container walls",
    playUrl: "/games/ironyard/",
    playTitle: "Plays in the browser on desktop, with a keyboard and mouse (about 17 MB)",
    detailsLabel: "Design Specs",
    details: [
      { label: "Tools", value: "Unity 6, URP, C#, HLSL shaders, Node.js WebSocket relay" },
      { label: "Focus", value: "Team deathmatch, bot squads, supply drops, online rooms of eight" },
      { label: "Controls", value: "WASD to move, mouse to aim, click to fire, right-click to aim down sights" },
    ],
    stats: [
      { label: "Download", value: "About 17 MB" },
      { label: "Engine", value: "Unity 6 · URP" },
      { label: "Runs on", value: "Desktop · Keyboard & mouse" },
    ],
    howTo: [
      { title: "First to 40", text: "Two teams of four, Cobalt and Ember. The first team to 40 kills wins, or the leader when the clock runs out. Bots fill every empty slot." },
      { title: "Supply drops", text: "Every seven kills calls a crate for your team. Hold F beside it to take the Hammer LMG, a hundred heavy rounds until you fall." },
      { title: "Play with friends", text: "Host a room and share the 4-letter code. Split up across both teams, or pick Team up and fight the bots together." },
    ],
    controls: [
      { action: "Move", keys: ["W", "A", "S", "D"] },
      { action: "Aim and fire", keys: ["Mouse", "Click"] },
      { action: "Aim down sights", keys: ["Right-click"] },
      { action: "Reload", keys: ["R"] },
      { action: "Switch gun", keys: ["1", "2", "or", "Wheel"] },
      { action: "Grenade (hold to cook)", keys: ["G"] },
      { action: "Sprint, crouch, jump", keys: ["Shift", "C", "Space"] },
      { action: "Lean", keys: ["Q", "E"] },
      { action: "Open the supply crate", keys: ["F"] },
      { action: "Scores, pause", keys: ["Tab", "Esc"] },
    ],
    touchNote: "Needs a keyboard and mouse: it does not run on phones.",
  },
];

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
