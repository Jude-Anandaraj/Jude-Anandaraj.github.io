import User from "../models/User.js";
import Download from "../models/Download.js";
import ApiError from "../utils/ApiError.js";
import { TOKEN_COOKIE } from "../middleware/authenticate.js";
import { EMAIL_TAKEN, cookieOptions, signToken } from "./authController.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WRONG_CURRENT = "Current password is incorrect";

/** Loads the signed-in user together with the password hash (needed to check the current password). */
async function loadWithHash(req) {
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user) throw ApiError.unauthorized("Account not found. Please sign in again");
  return user;
}

/**
 * PUT /auth/me  { name, email, currentPassword? }   (signed in)
 * Updates the name and/or email. Changing the email needs the current password.
 * The role can never be changed here.
 */
export async function updateProfile(req, res) {
  const body = req.body || {};
  const user = await loadWithHash(req);
  const errors = {};

  const name = body.name !== undefined ? String(body.name).trim() : user.name;
  const email = body.email !== undefined ? String(body.email).trim().toLowerCase() : user.email;

  if (name.length < 2) errors.name = "Name must be at least 2 characters";
  else if (name.length > 80) errors.name = "Name must be 80 characters or less";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address";
  if (Object.keys(errors).length) throw ApiError.badRequest("Please fix the highlighted fields", errors);

  const emailChanged = email !== user.email;
  if (emailChanged) {
    if (!body.currentPassword) {
      throw ApiError.badRequest("Enter your current password to change your email", {
        currentPassword: "Required to change your email",
      });
    }
    if (!(await user.checkPassword(String(body.currentPassword)))) {
      throw ApiError.badRequest(WRONG_CURRENT, { currentPassword: WRONG_CURRENT });
    }
    if (await User.exists({ email, _id: { $ne: user._id } })) {
      throw ApiError.conflict(EMAIL_TAKEN, { email: EMAIL_TAKEN });
    }
  }

  if (name === user.name && !emailChanged) {
    return res.json({ success: true, message: "Nothing to update", data: user.toPublic() });
  }

  user.name = name;
  user.email = email;
  await user.save();

  // Keep the download history readable under the new name / email
  await Download.updateMany({ user: user._id }, { $set: { userName: user.name, userEmail: user.email } });

  res.json({ success: true, message: "Profile updated", data: user.toPublic() });
}

/**
 * PUT /auth/me/password  { currentPassword, newPassword, confirmPassword }   (signed in)
 * Changes the password. Every other session is signed out; this one gets a fresh cookie.
 */
export async function changePassword(req, res) {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  const user = await loadWithHash(req);
  const errors = {};

  if (!currentPassword) errors.currentPassword = "Enter your current password";
  if (!newPassword || String(newPassword).length < 8) {
    errors.newPassword = "Password must be at least 8 characters";
  } else if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    errors.newPassword = "Password must include at least one letter and one number";
  }
  if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match";
  if (Object.keys(errors).length) throw ApiError.badRequest("Please fix the highlighted fields", errors);

  if (!(await user.checkPassword(String(currentPassword)))) {
    throw ApiError.badRequest(WRONG_CURRENT, { currentPassword: WRONG_CURRENT });
  }
  if (await user.checkPassword(String(newPassword))) {
    throw ApiError.badRequest("Choose a password you are not already using", {
      newPassword: "New password must be different from the current one",
    });
  }

  await user.setPassword(String(newPassword));
  await user.save();

  const token = signToken(user);
  res.cookie(TOKEN_COOKIE, token, cookieOptions(token));
  // The new token is also returned for clients that send it as a Bearer header (site hosted on another domain)
  res.json({ success: true, message: "Password changed. Other devices have been signed out.", data: { token } });
}

/** GET /api/downloads/mine   (signed in) - the member's own download history */
export async function myDownloads(req, res) {
  const items = await Download.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({
    success: true,
    count: items.length,
    data: items.map((d) => ({ _id: d._id, kind: d.kind, itemKey: d.itemKey, itemName: d.itemName, createdAt: d.createdAt })),
  });
}
