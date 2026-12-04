import ApiError from "../utils/ApiError.js";

/**
 * Must run after authenticate. Only lets admins through.
 * Responds 403 for signed-in users without the admin role.
 */
export default function authorizeAdmin(req, res, next) {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== "admin") {
    return next(ApiError.forbidden("Admin access only"));
  }
  next();
}
