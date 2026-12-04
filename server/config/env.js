import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Load the .env file from the project root (one level above /server)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
dotenv.config({ path: path.join(rootDir, ".env"), quiet: true });

/*
 * All configuration comes from environment variables.
 * Nothing secret (database password, JWT secret, admin password) lives in source code.
 */
const env = {
  rootDir,
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "2h",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5180",
  adminName: process.env.ADMIN_NAME || "JGR Admin",
  adminEmail: process.env.ADMIN_EMAIL || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
};

env.isProduction = env.nodeEnv === "production";

/**
 * Stops the process with a clear message when a required setting is missing.
 * @param {string[]} keys - names of the env properties above that must be set
 */
export function requireEnv(keys) {
  const names = {
    mongoUri: "MONGODB_URI",
    jwtSecret: "JWT_SECRET",
    adminEmail: "ADMIN_EMAIL",
    adminPassword: "ADMIN_PASSWORD",
  };
  const missing = keys.filter((key) => !env[key]).map((key) => names[key] || key);
  if (missing.length > 0) {
    console.error(
      `\nConfiguration error: missing ${missing.join(", ")}.\n` +
        `Copy .env.example to .env in the project root and fill in these values.\n`,
    );
    process.exit(1);
  }
  if (keys.includes("jwtSecret") && env.jwtSecret.length < 32) {
    console.error("\nConfiguration error: JWT_SECRET must be at least 32 characters long.\n");
    process.exit(1);
  }
}

export default env;
