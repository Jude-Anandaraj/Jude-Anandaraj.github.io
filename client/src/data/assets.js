/*
 * 3D asset library, copied from the original assets.html.
 * The .glb files are served from client/public/assets.
 */
export const assetSections = [
  { id: "characters", num: "01", title: "CHARACTERS", text: "Characters and creatures created for game development." },
  { id: "weapons", num: "02", title: "WEAPONS", text: "Original JGR Studios weapons, plus licensed CC BY models from credited artists." },
  { id: "environment", num: "03", title: "ENVIRONMENT", text: "Environmental assets for building immersive game worlds." },
  { id: "props", num: "04", title: "PROPS", text: "Props and interactive objects created for game scenes." },
  { id: "other", num: "05", title: "OTHER", text: "Experimental and miscellaneous 3D assets." },
];

const own = (name, file, text) => ({
  category: "weapons",
  name,
  file,
  format: "GLB",
  text,
  tags: ["ORIGINAL", "BLENDER", "GLB"],
  viewer: { exposure: "1" },
});

const credited = (name, file, size, text, type, author, sketchfab, note) => ({
  category: "weapons",
  name,
  file,
  format: `GLB · ${size}`,
  text,
  credit: { author, url: sketchfab ? `https://sketchfab.com/3d-models/${sketchfab}` : null, note },
  tags: [type, "CC BY", "GLB"],
  viewer: { exposure: "1.1", spin: true },
});

export const assets = [
  own("Axe", "/assets/AXE.glb", "A 3D axe created in Blender for game development."),
  own("Sword", "/assets/Sword1.glb", "A 3D sword created in Blender for game development."),
  own("Sword", "/assets/Sword2.glb", "A second 3D sword created in Blender for game development."),
  credited("M416", "/assets/weapons/M416.glb", "0.5 MB", "Modern 5.56 assault rifle with rail handguard and adjustable stock.", "ASSAULT RIFLE", "halloweeks", "4bdb0ab5effd4474a5984c68b0a0c762"),
  credited("AKM", "/assets/weapons/AKM.glb", "0.8 MB", "Classic 7.62 rifle with wooden furniture and a curved steel magazine.", "ASSAULT RIFLE", "armoredwave", "fe8b79ae8a8142fb9ba706912c6b9df8"),
  credited("SLR", "/assets/weapons/SLR.glb", "1.4 MB", "Battle rifle based on the FN FAL, wood and steel finish.", "ASSAULT RIFLE", "1514112", "7f548d1f79f7418fad852f3d7293ec2c"),
  credited("SKS", "/assets/weapons/SKS.glb", "0.4 MB", "Semi-automatic carbine with a hardwood stock.", "MARKSMAN RIFLE", "MaX3Dd", "ada722d492344cba8633be150eea7e85", "Bayonet removed."),
  credited("AWM", "/assets/weapons/AWM.glb", "0.7 MB", "Heavy bolt-action sniper rifle with a folding stock.", "SNIPER RIFLE", "ParaBellis69", "b7d187569cfd4a8fbb9fe10e76737dd8", "Scope removed, rear aperture added."),
  credited("M24", "/assets/weapons/M24.glb", "0.2 MB", "Bolt-action sniper rifle with a synthetic stock.", "SNIPER RIFLE", "Naudaff3D", "d40e74e2259549f5b025807163f1028c", "Scope removed, iron sights added."),
  credited("Kar98k", "/assets/weapons/Kar98k.glb", "1.5 MB", "WWII bolt-action rifle with a long wooden stock.", "SNIPER RIFLE", "dsamuta", "e88c90c8e203401fa28e8f4ef03e657f"),
  credited("S12K", "/assets/weapons/S12K.glb", "0.3 MB", "Magazine-fed semi-auto shotgun based on the Saiga-12.", "SHOTGUN", "42manako", "2f2cce6204f14a9e8f7812141e8d63a4"),
  credited("S1897", "/assets/weapons/S1897.glb", "0.8 MB", "Pump-action shotgun based on the Winchester 1897.", "SHOTGUN", "buh-late", "6194ecd23344442fb23f5820f895a0d8"),
  credited("UMP45", "/assets/weapons/UMP45.glb", "0.3 MB", "Polymer .45 submachine gun with a folding stock.", "SMG", "davidthe19th"),
  credited("Vector", "/assets/weapons/Vector.glb", "0.8 MB", "Compact SMG with a two-tone tan and black finish.", "SMG", "carolineblueeyes"),
  credited("MP5K", "/assets/weapons/MP5K.glb", "1.1 MB", "Short machine pistol with a vertical foregrip.", "SMG", "Shorty_Digitan"),
  credited("Micro UZI", "/assets/weapons/UZI.glb", "0.4 MB", "Compact machine pistol with a grip magazine.", "SMG", "FFeller"),
];
