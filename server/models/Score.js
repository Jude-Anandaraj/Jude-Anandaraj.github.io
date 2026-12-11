import mongoose from "mongoose";
import { BROWSER_GAMES } from "./GamePlay.js";

/*
 * Leaderboards for the browser games. Playing needs no account; saving a score to a board does.
 * Each board keeps ONE entry per member:
 *   kind "best"  - the member's best single result (order "desc": higher wins, "asc": lower wins, e.g. a time)
 *   kind "total" - results added up over time (career kills, match wins)
 * min / max reject results no real run can produce (max is per run for "total" boards).
 * unit "time" values are seconds, kept to a tenth.
 */
export const BOARDS = {
  hush: { game: "hush", label: "Best dive", unit: "points", kind: "best", order: "desc", min: 1, max: 1000000 },
  heatsink: { game: "heatsink", label: "Best run", unit: "points", kind: "best", order: "desc", min: 1, max: 10000000 },
  "twinlight-endless": { game: "twinlight", label: "Endless", unit: "stages", kind: "best", order: "desc", min: 1, max: 500 },
  "twinlight-meadow": { game: "twinlight", label: "Meadow", unit: "time", kind: "best", order: "asc", min: 15, max: 3600 },
  "twinlight-glowcaves": { game: "twinlight", label: "Glowcaves", unit: "time", kind: "best", order: "asc", min: 15, max: 3600 },
  "twinlight-sky-ruins": { game: "twinlight", label: "Sky Ruins", unit: "time", kind: "best", order: "asc", min: 15, max: 3600 },
  "twinlight-starfall": { game: "twinlight", label: "Starfall", unit: "time", kind: "best", order: "asc", min: 15, max: 3600 },
  "ironyard-kills": { game: "ironyard", label: "Career kills", unit: "kills", kind: "total", order: "desc", min: 1, max: 150 },
  "ironyard-wins": { game: "ironyard", label: "Match wins", unit: "wins", kind: "total", order: "desc", min: 1, max: 1 },
};

/** Public description of every board, in display order */
export const boardList = () =>
  Object.entries(BOARDS).map(([id, b]) => ({ id, ...b, gameName: BROWSER_GAMES[b.game] }));

const scoreSchema = new mongoose.Schema(
  {
    board: { type: String, enum: Object.keys(BOARDS), required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    value: { type: Number, required: true },
    // A short note shown beside the result, such as "Wave 7" or "Depth 5"
    detail: { type: String, trim: true, maxlength: 40, default: "" },
    runs: { type: Number, default: 0, min: 0 },
    // When the current value was reached (ties go to whoever got there first)
    achievedAt: { type: Date, default: Date.now },
    lastSubmit: { type: Date, default: Date.now },
  },
  { versionKey: false, timestamps: true },
);

scoreSchema.index({ board: 1, user: 1 }, { unique: true });
scoreSchema.index({ board: 1, value: -1, achievedAt: 1 });

export default mongoose.model("Score", scoreSchema);
