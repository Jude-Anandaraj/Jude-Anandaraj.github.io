import mongoose from "mongoose";
import env from "../config/env.js";

/** 404 for any /api or /auth URL that does not exist. */
export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Turns every error into a consistent JSON response:
 * { success: false, message, errors? }
 * Unexpected errors are logged but their details are not sent to the browser.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Errors we threw on purpose (ApiError)
  if (err.status && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // Mongoose validation errors -> 400 with one message per field
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.message;
    }
    return res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
  }

  // Bad ObjectId in a query
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}` });
  }

  // Unique index violation (for example a duplicate email or slug)
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    if (field === "email") {
      // Two sign-ups with the same email at the same moment
      return res.status(409).json({ success: false, message: "Email already exists", errors: { email: "Email already exists" } });
    }
    return res.status(409).json({ success: false, message: `That ${field} is already in use` });
  }

  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON" });
  }

  // Database not reachable
  if (err.name === "MongoServerSelectionError" || err.name === "MongoNetworkError") {
    console.error("Database unavailable:", err.message);
    return res.status(503).json({ success: false, message: "Database is not available. Try again shortly" });
  }

  console.error("Unexpected error:", err);
  return res.status(500).json({
    success: false,
    message: "Something went wrong on the server",
    ...(env.isProduction ? {} : { detail: err.message }),
  });
}
