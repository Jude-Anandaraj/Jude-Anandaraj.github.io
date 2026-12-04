import fs from "node:fs";
import path from "node:path";
import env from "../config/env.js";
import Download from "../models/Download.js";
import Project from "../models/Project.js";
import ApiError from "../utils/ApiError.js";

// The 3D models live in client/public/assets (Vite copies them to client/dist/assets)
const MODEL_DIRS = [path.join(env.rootDir, "client", "public", "assets"), path.join(env.rootDir, "client", "dist", "assets")];
const MODEL_FILE = /^[A-Za-z0-9_\- ]+(\/[A-Za-z0-9_\- ]+)*\.glb$/;

function logDownload(user, kind, itemKey, itemName) {
  return Download.create({
    user: user._id,
    userName: user.name,
    userEmail: user.email,
    userRole: user.role,
    kind,
    itemKey,
    itemName: String(itemName).slice(0, 120),
  });
}

/**
 * GET /api/downloads/game/:id  (signed in)
 * Records the download, then sends the browser to the game's installer.
 */
export async function downloadGame(req, res) {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound("Project not found");
  if (!project.downloadUrl) throw ApiError.notFound("This project has no download yet");

  await logDownload(req.user, "game", project._id.toString(), project.title);
  // ?format=json returns the link instead of redirecting (used when the site runs on another domain)
  if (req.query.format === "json") return res.json({ success: true, data: { url: project.downloadUrl } });
  res.redirect(302, project.downloadUrl);
}

/**
 * GET /api/downloads/model?file=weapons/M416.glb&name=M416  (signed in)
 * Only .glb files inside the assets folder can be requested (no "..", no other types).
 */
export async function downloadModel(req, res) {
  const file = String(req.query.file || "")
    .replace(/^\/?assets\//, "")
    .trim();
  if (!MODEL_FILE.test(file)) throw ApiError.badRequest("Unknown model file");

  const absolute = MODEL_DIRS.map((dir) => path.join(dir, file)).find(
    (candidate) => MODEL_DIRS.some((dir) => candidate.startsWith(dir + path.sep)) && fs.existsSync(candidate),
  );
  if (!absolute) throw ApiError.notFound("Model file not found");

  const name = String(req.query.name || path.basename(file, ".glb")).trim() || path.basename(file, ".glb");
  await logDownload(req.user, "model", file, name);
  res.download(absolute, path.basename(file));
}

/**
 * GET /api/admin/downloads  (admin)
 * Totals, a 14-day daily series, the most downloaded items and the latest activity.
 */
export async function downloadInsights(req, res) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 13);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [total, games, models, lastWeek, people, daily, top, recent, perItem] = await Promise.all([
    Download.countDocuments(),
    Download.countDocuments({ kind: "game" }),
    Download.countDocuments({ kind: "model" }),
    Download.countDocuments({ createdAt: { $gte: weekAgo } }),
    Download.distinct("user"),
    Download.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: req.query.tz || "UTC" } }, count: { $sum: 1 } } },
    ]).catch(() =>
      // Unknown time zone name -> fall back to UTC days
      Download.aggregate([
        { $match: { createdAt: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
    ),
    Download.aggregate([
      { $group: { _id: { kind: "$kind", itemKey: "$itemKey" }, name: { $last: "$itemName" }, count: { $sum: 1 }, last: { $max: "$createdAt" } } },
      { $sort: { count: -1, last: -1 } },
      { $limit: 6 },
    ]),
    Download.find().sort({ createdAt: -1 }).limit(25).lean(),
    Download.aggregate([{ $group: { _id: { kind: "$kind", itemKey: "$itemKey" }, count: { $sum: 1 } } }]),
  ]);

  res.json({
    success: true,
    data: {
      total,
      games,
      models,
      lastWeek,
      uniqueUsers: people.length,
      // "model:weapons/M416.glb" -> 3, "game:<projectId>" -> 5 (download badges on the public pages, admin only)
      counts: Object.fromEntries(perItem.map((p) => [`${p._id.kind}:${p._id.itemKey}`, p.count])),
      daily: daily.map((d) => ({ day: d._id, count: d.count })),
      top: top.map((t) => ({ kind: t._id.kind, itemKey: t._id.itemKey, name: t.name, count: t.count, last: t.last })),
      recent: recent.map((r) => ({
        _id: r._id,
        userName: r.userName,
        userEmail: r.userEmail,
        userRole: r.userRole,
        kind: r.kind,
        itemName: r.itemName,
        createdAt: r.createdAt,
      })),
    },
  });
}
