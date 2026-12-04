import GamePlay, { BROWSER_GAMES } from "../models/GamePlay.js";
import ApiError from "../utils/ApiError.js";

// The game page checks in every 30 s; a session seen in the last 75 s counts as "playing now"
export const LIVE_WINDOW_MS = 75 * 1000;
// A session that was quiet for longer than this is over (e.g. the tab was hidden); the page starts a new one
const RESUME_LIMIT_MS = 5 * 60 * 1000;
const MAX_SECONDS = 6 * 60 * 60;
const VISITOR_ID = /^[A-Za-z0-9-]{8,64}$/;

/* The tracker may send text/plain (no CORS preflight), so the body can arrive as a string */
function readBody(req) {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      throw ApiError.badRequest("Invalid request body");
    }
  }
  return req.body || {};
}

/**
 * POST /api/plays  { game, visitorId }  (public; a signed-in member is linked to the play)
 * Called by the game page once the game has loaded.
 */
export async function startPlay(req, res) {
  const { game, visitorId } = readBody(req);
  if (!Object.hasOwn(BROWSER_GAMES, game)) throw ApiError.badRequest("Unknown game");
  if (typeof visitorId !== "string" || !VISITOR_ID.test(visitorId)) throw ApiError.badRequest("Invalid visitor id");

  const play = await GamePlay.create({
    game,
    visitorId,
    ...(req.user ? { user: req.user._id, userName: req.user.name, userRole: req.user.role } : {}),
  });
  res.status(201).json({ success: true, data: { id: play._id } });
}

/**
 * POST /api/plays/:id/ping  { visitorId }  (public)
 * Keeps the session alive and updates how long it has been played.
 */
export async function pingPlay(req, res) {
  const { visitorId } = readBody(req);
  const play = await GamePlay.findById(req.params.id);
  if (!play || play.visitorId !== visitorId) throw ApiError.notFound("Play session not found");

  const now = new Date();
  if (now - play.lastSeen > RESUME_LIMIT_MS) throw new ApiError(410, "Play session ended");
  play.lastSeen = now;
  play.seconds = Math.min(MAX_SECONDS, Math.round((now - play.startedAt) / 1000));
  await play.save();
  res.json({ success: true, data: { seconds: play.seconds } });
}

/* Plays per day for the last 14 days, in the admin's time zone when it is valid */
function dailyPlays(match, tz) {
  const group = (timezone) => [
    { $match: match },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt", ...(timezone ? { timezone } : {}) } }, count: { $sum: 1 } } },
  ];
  return GamePlay.aggregate(group(tz || "UTC")).catch(() => GamePlay.aggregate(group(null)));
}

/**
 * GET /api/admin/plays  (admin)
 * For each browser game: playing now, total plays, players, play time, a 14-day series and the latest sessions.
 */
export async function playInsights(req, res) {
  const now = Date.now();
  const liveSince = new Date(now - LIVE_WINDOW_MS);
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 13);

  const games = await Promise.all(
    Object.entries(BROWSER_GAMES).map(async ([slug, name]) => {
      const [playingNow, total, lastWeek, visitors, members, time, daily, recent] = await Promise.all([
        GamePlay.countDocuments({ game: slug, lastSeen: { $gte: liveSince } }),
        GamePlay.countDocuments({ game: slug }),
        GamePlay.countDocuments({ game: slug, startedAt: { $gte: weekAgo } }),
        GamePlay.distinct("visitorId", { game: slug }),
        GamePlay.distinct("user", { game: slug, user: { $exists: true } }),
        GamePlay.aggregate([{ $match: { game: slug } }, { $group: { _id: null, sum: { $sum: "$seconds" }, avg: { $avg: "$seconds" } } }]),
        dailyPlays({ game: slug, startedAt: { $gte: start } }, req.query.tz),
        GamePlay.find({ game: slug }).sort({ startedAt: -1 }).limit(25).lean(),
      ]);
      return {
        slug,
        name,
        playingNow,
        total,
        lastWeek,
        players: visitors.length,
        members: members.length,
        totalSeconds: time[0]?.sum || 0,
        avgSeconds: Math.round(time[0]?.avg || 0),
        daily: daily.map((d) => ({ day: d._id, count: d.count })),
        recent: recent.map((p) => ({
          _id: p._id,
          player: p.userName || "Guest",
          member: Boolean(p.user),
          role: p.userRole || null,
          startedAt: p.startedAt,
          seconds: p.seconds,
          live: p.lastSeen >= liveSince,
        })),
      };
    }),
  );

  res.json({ success: true, data: { liveWindowSeconds: LIVE_WINDOW_MS / 1000, games } });
}
