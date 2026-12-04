/*
 * Imports the real JGR Studios content into MongoDB.
 *   npm run seed:portfolio
 *
 * Idempotent: a record is only inserted when it is not there yet
 * (projects by slug, qualifications by institution + program, contacts by label).
 * Existing records - including anything the admin edited - are never
 * overwritten, and nothing is ever deleted.
 */
import env, { requireEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import Project from "../models/Project.js";
import Qualification from "../models/Qualification.js";
import Contact from "../models/Contact.js";
import { contacts, projects, qualifications } from "./portfolioData.js";

requireEnv(["mongoUri"]);

async function insertMissing(Model, items, keyOf, label) {
  let added = 0;
  for (const item of items) {
    const exists = await Model.exists(keyOf(item));
    if (!exists) {
      await Model.create(item);
      added += 1;
    }
  }
  console.log(`${label}: ${added} added, ${items.length - added} already present`);
}

let exitCode = 0;
try {
  await connectDatabase(env.mongoUri);
  await insertMissing(Project, projects, (p) => ({ slug: p.slug }), "Projects");
  await insertMissing(
    Qualification,
    qualifications,
    (q) => ({ institution: q.institution, program: q.program }),
    "Qualifications",
  );
  await insertMissing(Contact, contacts, (c) => ({ label: c.label }), "Contacts");
} catch (err) {
  console.error("Seeding portfolio data failed:", err.message);
  exitCode = 1;
} finally {
  await disconnectDatabase();
}
process.exit(exitCode);
