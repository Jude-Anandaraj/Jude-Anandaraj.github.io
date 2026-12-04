import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { TOKEN_COOKIE } from "../middleware/authenticate.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Creates a signed JWT for a user. "sub" is the user id. */
export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn,
  });
}

/** Cookie settings: HttpOnly so page scripts can never read the token. */
export function cookieOptions(token) {
  const { exp } = jwt.decode(token);
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    maxAge: exp * 1000 - Date.now(),
  };
}

function validateSignup({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!name || String(name).trim().length < 2) errors.name = "Enter your full name (at least 2 characters)";
  if (!email || !EMAIL_RE.test(String(email).trim())) errors.email = "Enter a valid email address";
  if (!password || String(password).length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = "Password must include at least one letter and one number";
  }
  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }
  return errors;
}

/**
 * POST /auth/signup
 * Creates a regular user. The role is always "user" - any role sent by the client is ignored.
 */
export const EMAIL_TAKEN = "Email already exists";
export const SIGNIN_MISMATCH = "Email and password do not match";

/**
 * POST /auth/check-email  { email } -> { available }
 * Lets the Sign Up form say "Email already exists" as soon as the field is filled.
 */
export async function checkEmail(req, res) {
  const email = String(req.body?.email || "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw ApiError.badRequest("Enter a valid email address", { email: "Enter a valid email address" });
  }
  const taken = Boolean(await User.exists({ email }));
  res.json({ success: true, data: { available: !taken, ...(taken ? { message: EMAIL_TAKEN } : {}) } });
}

export async function signup(req, res) {
  const body = req.body || {};
  const errors = validateSignup(body);
  if (Object.keys(errors).length > 0) {
    throw ApiError.badRequest("Please fix the highlighted fields", errors);
  }

  const email = String(body.email).trim().toLowerCase();
  if (await User.exists({ email })) {
    throw ApiError.conflict(EMAIL_TAKEN, { email: EMAIL_TAKEN });
  }

  const user = new User({ name: String(body.name).trim(), email, role: "user" });
  await user.setPassword(String(body.password));
  await user.save();

  res.status(201).json({
    success: true,
    message: "Account created. You can sign in now.",
    data: user.toPublic(),
  });
}

/**
 * POST /auth/signin
 * Checks the email + password and sets the JWT in an HttpOnly cookie.
 * The same generic message is used for a wrong email or a wrong password.
 */
export async function signin(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    throw ApiError.badRequest("Email and password are required");
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select("+passwordHash");
  const valid = user ? await user.checkPassword(String(password)) : false;
  if (!valid) {
    // Same message for an unknown email and a wrong password, so the form
    // never reveals which part was wrong (standard practice on real sites)
    throw ApiError.unauthorized(SIGNIN_MISMATCH);
  }

  const token = signToken(user);
  res.cookie(TOKEN_COOKIE, token, cookieOptions(token));
  res.json({
    success: true,
    message: `Welcome back, ${user.name}`,
    data: { user: user.toPublic(), token },
  });
}

/**
 * GET /auth/signout
 * Clears the token cookie. JWTs are stateless, so a copied token stays valid
 * until it expires (JWT_EXPIRES_IN); the browser session itself is ended.
 */
export function signout(req, res) {
  res.clearCookie(TOKEN_COOKIE, { httpOnly: true, sameSite: "lax", secure: env.isProduction, path: "/" });
  res.json({ success: true, message: "Signed out" });
}

/** GET /auth/me - returns the signed-in user (used to restore the session after a refresh). */
export function me(req, res) {
  res.json({ success: true, data: req.user.toPublic() });
}
