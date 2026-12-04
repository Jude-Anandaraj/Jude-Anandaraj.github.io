/*
 * Creates the predefined admin account in MongoDB.
 *   npm run seed:admin
 *
 * Reads ADMIN_EMAIL, ADMIN_PASSWORD (and optional ADMIN_NAME) from .env.
 * Safe to run again: an existing account is never changed, so the
 * admin password is not reset by accident.
 */
import env, { requireEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import User from "../models/User.js";

requireEnv(["mongoUri", "adminEmail", "adminPassword"]);

if (env.adminPassword.length < 8) {
  console.error("ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

let exitCode = 0;
try {
  await connectDatabase(env.mongoUri);
  const email = env.adminEmail.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing && existing.role === "admin") {
    console.log(`Admin account already exists (${email}). Nothing changed.`);
  } else if (existing) {
    console.error(
      `A regular user already uses ${email}. It was NOT promoted automatically.\n` +
        "Choose a different ADMIN_EMAIL in .env, or change the role of that user yourself.",
    );
    exitCode = 1;
  } else {
    const admin = new User({ name: env.adminName, email, role: "admin" });
    await admin.setPassword(env.adminPassword);
    await admin.save();
    console.log(`Admin account created: ${email}`);
  }
} catch (err) {
  console.error("Seeding the admin failed:", err.message);
  exitCode = 1;
} finally {
  await disconnectDatabase();
}
process.exit(exitCode);
