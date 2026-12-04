import Project from "../models/Project.js";
import crudFactory from "./crudFactory.js";

/** Turns a title into a slug: "JGR: Justice Guardians" -> "jgr-justice-guardians" */
export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Accepts arrays or newline / comma separated text from forms
function toList(value, separator = /\r?\n|,/) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  return String(value || "")
    .split(separator)
    .map((v) => v.trim())
    .filter(Boolean);
}

async function prepare(data, existing) {
  const out = { ...data };

  // Create a slug from the title when none is given
  if (!existing && !out.slug && out.title) out.slug = slugify(out.title);
  if (out.slug !== undefined) out.slug = slugify(out.slug);

  if (out.tools !== undefined) out.tools = toList(out.tools);
  if (out.phases !== undefined) out.phases = toList(out.phases);
  if (out.details !== undefined && !Array.isArray(out.details)) out.details = [];
  if (out.images !== undefined && !Array.isArray(out.images)) out.images = [];
  if (out.progress !== undefined && out.progress !== "") out.progress = Number(out.progress);
  if (out.displayOrder !== undefined && out.displayOrder !== "") out.displayOrder = Number(out.displayOrder);
  return out;
}

/*
 * The game installer link is never sent to guests or regular users.
 * They see hasDownload: true and download through /api/downloads/game/:id,
 * which requires sign-in and records the download. Only the admin (who edits it) gets the URL.
 */
function present(doc, req) {
  const data = doc.toJSON();
  data.hasDownload = Boolean(data.downloadUrl);
  if (req.user?.role !== "admin") delete data.downloadUrl;
  return data;
}

const projectController = crudFactory(Project, {
  name: "Project",
  fields: [
    "title",
    "slug",
    "category",
    "description",
    "designFocus",
    "status",
    "role",
    "tools",
    "thumbnail",
    "thumbnailAlt",
    "images",
    "detailsLabel",
    "details",
    "downloadUrl",
    "downloadLabel",
    "downloadTitle",
    "trailerUrl",
    "progress",
    "phases",
    "currentPhase",
    "displayOrder",
  ],
  sort: { displayOrder: 1, createdAt: 1 },
  prepare,
  present,
});

export default projectController;
