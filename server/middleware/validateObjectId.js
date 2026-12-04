import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";

/** Responds 400 when the :id in the URL is not a valid MongoDB ObjectId. */
export default function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(ApiError.badRequest("Invalid id"));
  }
  next();
}
