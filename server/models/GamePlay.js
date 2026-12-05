import mongoose from "mongoose";

/* Browser games that report plays (slug -> name). The game files live in client/public/games/<slug>/ */
export const BROWSER_GAMES = { hush: "Hush", twinlight: "Twinlight", heatsink: "Heatsink", ironyard: "Ironyard" };

/*
 * GamePlay = one play session of a browser game. Anyone can play (no account needed):
 * a visitor is a random id kept in the browser, and a signed-in member is also linked to their account.
 * The game page reports every 30 seconds while it is open, so lastSeen shows who is playing right now.
 */
const gamePlaySchema = new mongoose.Schema(
  {
    game: { type: String, enum: Object.keys(BROWSER_GAMES), required: true },
    visitorId: { type: String, match: /^[A-Za-z0-9-]{8,64}$/, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: { type: String, trim: true, maxlength: 80 },
    userRole: { type: String, enum: ["user", "admin"] },
    startedAt: { type: Date, default: Date.now },
    lastSeen: { type: Date, default: Date.now },
    seconds: { type: Number, default: 0, min: 0 },
  },
  { versionKey: false },
);

gamePlaySchema.index({ game: 1, lastSeen: -1 });
gamePlaySchema.index({ startedAt: -1 });

export default mongoose.model("GamePlay", gamePlaySchema);
