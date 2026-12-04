import mongoose from "mongoose";

export const INQUIRY_STATUSES = ["new", "read", "replied", "archived"];

/*
 * Inquiry = a private message sent with the public contact form.
 * Anyone can create one. Only the admin can list, read, update or delete them.
 */
const inquirySchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      maxlength: [60, "First name must be 60 characters or less"],
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      maxlength: [60, "Last name must be 60 characters or less"],
    },
    emailAddress: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    contactNumber: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      minlength: [10, "Message must be at least 10 characters"],
      maxlength: [2000, "Message must be 2000 characters or less"],
    },
    status: {
      type: String,
      enum: { values: INQUIRY_STATUSES, message: "Status must be new, read, replied or archived" },
      default: "new",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Inquiry", inquirySchema);
