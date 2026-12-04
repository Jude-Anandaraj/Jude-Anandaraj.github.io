import mongoose from "mongoose";

export const DOWNLOAD_KINDS = ["game", "model"];

/*
 * Download = one file download by a signed-in account.
 * Written by the server only (never by a client form). Read by the admin console.
 */
const downloadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, trim: true, maxlength: 80, required: true },
    userEmail: { type: String, trim: true, lowercase: true, required: true },
    userRole: { type: String, enum: ["user", "admin"], required: true },
    kind: { type: String, enum: DOWNLOAD_KINDS, required: true },
    // Project _id for games, file path (e.g. "weapons/M416.glb") for 3D models
    itemKey: { type: String, trim: true, maxlength: 200, required: true },
    itemName: { type: String, trim: true, maxlength: 120, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

downloadSchema.index({ createdAt: -1 });
downloadSchema.index({ kind: 1, itemKey: 1 });

export default mongoose.model("Download", downloadSchema);
