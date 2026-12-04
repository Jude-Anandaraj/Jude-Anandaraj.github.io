import Project from "../models/Project.js";
import Qualification from "../models/Qualification.js";
import Contact from "../models/Contact.js";
import Inquiry from "../models/Inquiry.js";
import User from "../models/User.js";
import Download from "../models/Download.js";

/** GET /api/admin/stats - live totals for the admin dashboard (admin only). */
export async function adminStats(req, res) {
  const [projects, upcoming, qualifications, contacts, inquiries, newInquiries, users, downloads] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: "upcoming" }),
    Qualification.countDocuments(),
    Contact.countDocuments(),
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ status: "new" }),
    User.countDocuments(),
    Download.countDocuments(),
  ]);
  res.json({
    success: true,
    data: { projects, upcoming, qualifications, contacts, inquiries, newInquiries, users, downloads },
  });
}
