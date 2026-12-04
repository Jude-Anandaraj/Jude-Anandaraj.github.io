import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

export const TOKEN_COOKIE = "jgr_token";

/** Reads the JWT from the HttpOnly cookie, or from an "Authorization: Bearer" header (API tools). */
function readToken(req) {
  if (req.cookies && req.cookies[TOKEN_COOKIE]) return req.cookies[TOKEN_COOKIE];
  const header = req.get("authorization") || "";
  if (header.startsWith("Bearer ")) return header.slice(7).trim();
  return null;
}

/**
 * Requires a valid JWT. Loads the user from MongoDB so a deleted user
 * or a changed role takes effect right away. Puts the user in req.user.
 * Responds 401 if the token is missing, invalid or expired.
 */
export default async function authenticate(req, res, next) {
  const token = readToken(req);
  if (!token) return next(ApiError.unauthorized());

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Your session has expired. Please sign in again"
        : "Invalid session. Please sign in again";
    return next(ApiError.unauthorized(message));
  }

  const user = await User.findById(payload.sub).select("+passwordChangedAt");
  if (!user) return next(ApiError.unauthorized("Account not found. Please sign in again"));
  // A password change signs out every session that was opened before it
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    return next(ApiError.unauthorized("Your password was changed. Please sign in again"));
  }

  req.user = user;
  next();
}
