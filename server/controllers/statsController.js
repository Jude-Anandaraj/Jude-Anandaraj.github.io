import Project from "../models/Project.js";
import Qualification from "../models/Qualification.js";
import Contact from "../models/Contact.js";
import Inquiry from "../models/Inquiry.js";
import User from "../models/User.js";
import Download from "../models/Download.js";
import GamePlay from "../models/GamePlay.js";
import { LIVE_WINDOW_MS } from "./playController.js";

/** GET /api/admin/stats - live totals for the admin dashboard (admin only). */
export async function adminStats(req, res) {
  const liveSince = new Date(Date.now() - LIVE_WINDOW_MS);
  const [projects, upcoming, qualifications, contacts, inquiries, newInquiries, users, downloads, plays, playingNow] =
    await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ status: "upcoming" }),
      Qualification.countDocuments(),
      Contact.countDocuments(),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: "new" }),
      User.countDocuments(),
      Download.countDocuments(),
      GamePlay.countDocuments(),
      GamePlay.countDocuments({ lastSeen: { $gte: liveSince } }),
    ]);
  res.json({
    success: true,
    data: { projects, upcoming, qualifications, contacts, inquiries, newInquiries, users, downloads, plays, playingNow },
  });
}
