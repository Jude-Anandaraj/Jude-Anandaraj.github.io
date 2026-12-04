import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const ROLES = ["user", "admin"];
const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name must be 80 characters or less"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    // Only the bcrypt hash is stored, never the plain password.
    // select: false keeps it out of query results unless asked for.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      default: "user",
    },
    // Tokens issued before this moment stop working (set when the password changes)
    passwordChangedAt: { type: Date, select: false },
  },
  { timestamps: true },
);

/** Hashes a plain password and stores it on the user. */
userSchema.methods.setPassword = async function setPassword(plainPassword) {
  this.passwordHash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
  if (!this.isNew) this.passwordChangedAt = new Date();
};

/** Compares a plain password with the stored hash. */
userSchema.methods.checkPassword = function checkPassword(plainPassword) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(plainPassword, this.passwordHash);
};

/** Safe public view of a user (no hash). */
userSchema.methods.toPublic = function toPublic() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model("User", userSchema);
