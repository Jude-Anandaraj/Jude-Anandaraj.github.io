import env, { requireEnv } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import app from "./app.js";

// Stop with a clear message if MONGODB_URI or JWT_SECRET are missing
requireEnv(["mongoUri", "jwtSecret"]);

try {
  await connectDatabase(env.mongoUri);
} catch (err) {
  console.error(`\nCould not connect to MongoDB: ${err.message}`);
  console.error("Check MONGODB_URI in .env and that your IP is allowed in MongoDB Atlas.\n");
  process.exit(1);
}

// Express 5 calls this callback with an error when the port cannot be opened,
// so only report success when there is no error.
app.listen(env.port, (err) => {
  if (err) {
    if (err.code === "EADDRINUSE") {
      console.error(
        `Port ${env.port} is already in use (another server is running).\n` +
          `Stop it, or set a different PORT in .env.`,
      );
      process.exit(1);
    }
    throw err;
  }
  console.log(`JGR Studios API running on http://localhost:${env.port}`);
});
