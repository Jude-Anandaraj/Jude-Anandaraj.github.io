import mongoose from "mongoose";

export const CONTACT_TYPES = ["email", "phone", "location", "website", "social"];

/*
 * Contact = a PUBLIC contact channel managed by the admin
 * (for example the studio email or the GitHub profile).
 * Everyone can read these; only the admin can create, update or delete them.
 *
 * Private messages sent with the contact form are stored separately
 * in the Inquiry model, which only the admin can read.
 */
const contactSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, "Label is required"],
      trim: true,
      maxlength: [60, "Label must be 60 characters or less"],
    },
    type: {
      type: String,
      enum: { values: CONTACT_TYPES, message: "Type must be email, phone, location, website or social" },
      required: [true, "Type is required"],
    },
    value: {
      type: String,
      required: [true, "Value is required"],
      trim: true,
      maxlength: [160, "Value must be 160 characters or less"],
    },
    // Optional link (mailto:, tel: or https://)
    url: { type: String, trim: true, maxlength: 300, default: "" },
    // The primary email is shown as the big "Email Me Directly" button
    isPrimary: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Contact", contactSchema);
