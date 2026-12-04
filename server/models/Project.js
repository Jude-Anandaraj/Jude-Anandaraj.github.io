import mongoose from "mongoose";

export const PROJECT_STATUSES = ["playable", "in-development", "upcoming"];

// One "Design Specs" / "Game Systems" row, e.g. { label: "Tools", value: "Unity, ProBuilder" }
const detailSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    value: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { _id: false },
);

// One screenshot in the project's gallery
const imageSchema = new mongoose.Schema(
  {
    src: { type: String, required: true, trim: true },
    caption: { type: String, trim: true, maxlength: 60, default: "" },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [120, "Title must be 120 characters or less"],
    },
    // URL-friendly id, also used by the seed script to avoid duplicates
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only use lowercase letters, numbers and dashes"],
    },
    // Small label above the title, e.g. "Horror Level Design"
    category: { type: String, trim: true, maxlength: 80, default: "" },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description must be 1000 characters or less"],
    },
    designFocus: { type: String, trim: true, maxlength: 1000, default: "" },
    status: {
      type: String,
      enum: { values: PROJECT_STATUSES, message: "Status must be playable, in-development or upcoming" },
      default: "in-development",
    },
    role: { type: String, trim: true, maxlength: 120, default: "" },
    tools: [{ type: String, trim: true, maxlength: 40 }],
    thumbnail: { type: String, trim: true, default: "" },
    thumbnailAlt: { type: String, trim: true, maxlength: 160, default: "" },
    images: [imageSchema],
    // Label of the button that opens the details pane ("Design Specs", "Game Systems")
    detailsLabel: { type: String, trim: true, maxlength: 40, default: "Design Specs" },
    details: [detailSchema],
    downloadUrl: { type: String, trim: true, default: "" },
    downloadLabel: { type: String, trim: true, maxlength: 60, default: "" },
    downloadTitle: { type: String, trim: true, maxlength: 120, default: "" },
    trailerUrl: { type: String, trim: true, default: "" },
    // Used by upcoming projects (progress bar + phase list)
    progress: { type: Number, min: 0, max: 100, default: 0 },
    phases: [{ type: String, trim: true, maxlength: 40 }],
    currentPhase: { type: String, trim: true, maxlength: 40, default: "" },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Project", projectSchema);
