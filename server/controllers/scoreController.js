import Score, { BOARDS, boardList } from "../models/Score.js";
import ApiError from "../utils/ApiError.js";

// A member can send a result to the same board at most this often (a run takes far longer)
const MIN_GAP_MS = 2000;
const MAX_LIMIT = 50;
const DAY = 24 * 60 * 60 * 1000;
/** Best-run boards can be narrowed to records set recently; totals always count every match */
const PERIODS = { week: 7 * DAY, month: 30 * DAY };

/* The tracker-style game pages may send text/plain (no CORS preflight), so the body can be a string */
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

function boardOr404(id) {
  if (!Object.hasOwn(BOARDS, id)) throw ApiError.notFound("Unknown leaderboard");
  return BOARDS[id];
}

/** Leaderboards are public, so they show a first name and last initial, never the full name */
export function publicName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Player";
  const first = parts[0].slice(0, 20);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
}

const sortFor = (cfg) => ({ value: cfg.order === "desc" ? -1 : 1, achievedAt: 1, _id: 1 });

/** 1 + how many entries are ahead (better value, or the same value reached earlier) */
async function rankOf(board, cfg, entry, extra = {}) {
  const better = cfg.order === "desc" ? { $gt: entry.value } : { $lt: entry.value };
  const ahead = await Score.countDocuments({
    board,
    ...extra,
    $or: [{ value: better }, { value: entry.value, achievedAt: { $lt: entry.achievedAt } }],
  });
  return ahead + 1;
}

const row = (entry, rank, userId) => ({
  id: entry._id,
  rank,
  name: publicName(entry.user?.name),
  value: entry.value,
  detail: entry.detail,
  runs: entry.runs,
  achievedAt: entry.achievedAt,
  you: Boolean(userId && entry.user && String(entry.user._id) === String(userId)),
});

/**
 * POST /api/scores  { board, value, detail }  (members only)
 * Called by a game page when a run ends. Keeps the member's best (or adds to their total)
 * and answers with their rank, so the game page can say "New best, #4 of 31".
 */
export async function submitScore(req, res) {
  const { board, value, detail } = readBody(req);
  const cfg = boardOr404(board);

  if (typeof value !== "number" || !Number.isFinite(value)) throw ApiError.badRequest("The score must be a number");
  const v = cfg.unit === "time" ? Math.round(value * 10) / 10 : Math.round(value);
  if (v < cfg.min || v > cfg.max) throw ApiError.badRequest("That score is outside what this game allows");
  const note = String(detail ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 40);

  const now = new Date();
  let entry = await Score.findOne({ board, user: req.user._id });
  if (entry && now - entry.lastSubmit < MIN_GAP_MS) throw new ApiError(429, "Scores are arriving too fast");

  let improved = false;
  let previous = null;
  if (!entry) {
    entry = new Score({ board, user: req.user._id, value: v, detail: note, achievedAt: now });
    improved = true;
  } else if (cfg.kind === "total") {
    previous = entry.value;
    entry.value += v;
    entry.detail = note || entry.detail;
    entry.achievedAt = now;
    improved = true;
  } else {
    previous = entry.value;
    const better = cfg.order === "desc" ? v > entry.value : v < entry.value;
    if (better) {
      entry.value = v;
      entry.detail = note;
      entry.achievedAt = now;
      improved = true;
    }
  }
  entry.runs += 1;
  entry.lastSubmit = now;
  await entry.save();

  const [rank, count] = await Promise.all([rankOf(board, cfg, entry), Score.countDocuments({ board })]);
  res.status(improved && previous === null ? 201 : 200).json({
    success: true,
    data: { board, kind: cfg.kind, submitted: v, best: entry.value, previous, improved, rank, count },
  });
}

/**
 * GET /api/scores/:board?limit=20&period=all|month|week  (public; a signed-in member also gets their own place)
 * period narrows a best-run board to records set in the last 7 or 30 days.
 */
export async function getBoard(req, res) {
  const cfg = boardOr404(req.params.board);
  const board = req.params.board;
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const userId = req.user?._id;
  const period = cfg.kind === "best" && Object.hasOwn(PERIODS, req.query.period) ? req.query.period : "all";
  const extra = period === "all" ? {} : { achievedAt: { $gte: new Date(Date.now() - PERIODS[period]) } };
  const match = { board, ...extra };

  const [entries, count, total, mine, sums] = await Promise.all([
    Score.find(match).sort(sortFor(cfg)).limit(limit).populate("user", "name").lean(),
    Score.countDocuments(match),
    period === "all" ? null : Score.countDocuments({ board }),
    userId ? Score.findOne({ ...match, user: userId }).populate("user", "name").lean() : null,
    Score.aggregate([{ $match: { board } }, { $group: { _id: null, runs: { $sum: "$runs" } } }]),
  ]);

  const rows = entries.map((e, i) => row(e, i + 1, userId));
  let me = rows.find((r) => r.you) || null;
  if (!me && mine) me = row(mine, await rankOf(board, cfg, mine, extra), userId);

  res.json({
    success: true,
    data: {
      board: { id: board, ...cfg },
      period,
      count,
      total: total ?? count,
      runs: sums[0]?.runs || 0,
      entries: rows,
      me,
    },
  });
}

/**
 * GET /api/scores  (public)
 * Every board with its top three, for the leaderboard page and the play page.
 */
export async function getOverview(req, res) {
  const userId = req.user?._id;
  const [boards, sums, players, latest] = await Promise.all([
    Promise.all(
      boardList().map(async (b) => {
        const [top, count] = await Promise.all([
          Score.find({ board: b.id }).sort(sortFor(b)).limit(3).populate("user", "name").lean(),
          Score.countDocuments({ board: b.id }),
        ]);
        return { ...b, count, top: top.map((e, i) => row(e, i + 1, userId)) };
      }),
    ),
    Score.aggregate([{ $group: { _id: "$board", runs: { $sum: "$runs" } } }]),
    Score.distinct("user"),
    // The newest results across every board, for the "Latest records" feed
    Score.find().sort({ achievedAt: -1 }).limit(8).populate("user", "name").lean(),
  ]);

  const runsBy = new Map(sums.map((x) => [x._id, x.runs]));
  for (const b of boards) b.runs = runsBy.get(b.id) || 0;
  const recent = latest
    .filter((e) => Object.hasOwn(BOARDS, e.board))
    .map((e) => ({ ...row(e, null, userId), board: e.board }));

  res.json({
    success: true,
    data: {
      boards,
      stats: { players: players.length, runs: boards.reduce((n, b) => n + b.runs, 0), boards: boards.length },
      recent,
    },
  });
}

/**
 * GET /api/scores/me  (members)
 * The member's own entry and place on every board they have played.
 */
export async function getMine(req, res) {
  const entries = await Score.find({ user: req.user._id }).lean();
  const byBoard = new Map(entries.map((e) => [e.board, e]));
  const boards = [];
  for (const b of boardList()) {
    const e = byBoard.get(b.id);
    if (!e) continue;
    const [rank, count] = await Promise.all([rankOf(b.id, b, e), Score.countDocuments({ board: b.id })]);
    boards.push({ ...b, value: e.value, detail: e.detail, runs: e.runs, achievedAt: e.achievedAt, rank, count });
  }
  res.json({ success: true, data: { boards } });
}

/**
 * DELETE /api/scores/entry/:id  (admin)
 * Removes one entry from a board, for results that are clearly not real.
 */
export async function removeEntry(req, res) {
  const gone = await Score.findByIdAndDelete(req.params.id);
  if (!gone) throw ApiError.notFound("Leaderboard entry not found");
  res.json({ success: true, message: "Entry removed" });
}
