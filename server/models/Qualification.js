import mongoose from "mongoose";

export const QUALIFICATION_STATUSES = ["In progress", "Completed", "Planned"];

const qualificationSchema = new mongoose.Schema(
  {
    institution: {
      type: String,
      required: [true, "Institution is required"],
      trim: true,
      maxlength: [120, "Institution must be 120 characters or less"],
    },
    program: {
      type: String,
      required: [true, "Program is required"],
      trim: true,
      maxlength: [160, "Program must be 160 characters or less"],
    },
    credential: { type: String, trim: true, maxlength: 120, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    // Kept as text so values like "Fall 2026" or "January 2026" are allowed
    startDate: { type: String, trim: true, maxlength: 40, default: "" },
    endDate: { type: String, trim: true, maxlength: 40, default: "" },
    status: {
      type: String,
      enum: { values: QUALIFICATION_STATUSES, message: "Status must be In progress, Completed or Planned" },
      default: "In progress",
    },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    courses: [{ type: String, trim: true, maxlength: 80 }],
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Qualification", qualificationSchema);
