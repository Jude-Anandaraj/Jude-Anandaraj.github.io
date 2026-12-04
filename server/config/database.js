import dns from "node:dns";
import mongoose from "mongoose";

// mongodb+srv:// needs a DNS SRV lookup. Some networks (e.g. phone hotspots)
// answer Node's resolver with a bad reply (EBADRESP / ECONNREFUSED), so on
// that kind of failure we retry once using public DNS servers.
const SRV_DNS_ERRORS = /querySrv|EBADRESP|ECONNREFUSED|ETIMEOUT|ESERVFAIL/;
const PUBLIC_DNS = ["1.1.1.1", "8.8.8.8"];

/**
 * Connects to MongoDB. Throws if the connection fails, so the server never
 * pretends to be connected.
 */
export async function connectDatabase(uri, options = {}) {
  mongoose.set("strictQuery", true);
  const connectOptions = { serverSelectionTimeoutMS: 10000, ...options };
  try {
    await mongoose.connect(uri, connectOptions);
  } catch (err) {
    if (!uri.startsWith("mongodb+srv://") || !SRV_DNS_ERRORS.test(err.message)) throw err;
    console.warn(`DNS lookup for MongoDB failed (${err.message}). Retrying with public DNS...`);
    dns.setServers(PUBLIC_DNS);
    await mongoose.connect(uri, connectOptions);
  }
  const { host, name } = mongoose.connection;
  console.log(`MongoDB connected: ${host} / database "${name}"`);

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB error:", err.message);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
