/*
 * Form definitions for each collection the admin manages.
 * ResourceManager builds the table and the create/edit form from these.
 *   toForm(doc)   -> values shown in the form
 *   toApi(values) -> body sent to the API
 */

const lines = (arr) => (Array.isArray(arr) ? arr.join("\n") : "");
const splitLines = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export const projectResource = {
  key: "projects",
  title: "Projects",
  singular: "Project",
  columns: [
    { key: "title", label: "Title" },
    { key: "status", label: "Status", badge: true },
    { key: "category", label: "Category" },
    { key: "progress", label: "Progress", render: (p) => (p.status === "upcoming" ? `${p.progress}%` : "—") },
    { key: "displayOrder", label: "Order" },
  ],
  fields: [
    { name: "title", label: "Title", required: true, maxLength: 120 },
    { name: "slug", label: "Slug (URL id)", hint: "Leave empty to generate it from the title" },
    { name: "category", label: "Category / tag line", placeholder: "Atmospheric Puzzle Game" },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: [
        { value: "playable", label: "Playable (featured)" },
        { value: "in-development", label: "In development (featured)" },
        { value: "upcoming", label: "Upcoming (in blockout)" },
      ],
    },
    { name: "description", label: "Description", type: "textarea", required: true, wide: true },
    { name: "designFocus", label: "Design focus", type: "textarea", wide: true },
    { name: "role", label: "My role" },
    { name: "tools", label: "Tools", hint: "Comma separated: Unity, Blender" },
    { name: "thumbnail", label: "Thumbnail URL", placeholder: "/images/jgr-home.jpg" },
    { name: "thumbnailAlt", label: "Thumbnail alt text" },
    { name: "detailsLabel", label: "Details button label", placeholder: "Design Specs" },
    {
      name: "details",
      label: "Details (one per line: Label: value)",
      type: "textarea",
      wide: true,
      placeholder: "Core Mechanic: Room escape, puzzle solving, and atmospheric progression.",
    },
    {
      name: "images",
      label: "Screenshots (one per line: url | caption)",
      type: "textarea",
      wide: true,
      placeholder: "/images/jgr-home.jpg | Home Screen",
    },
    { name: "downloadUrl", label: "Download URL", type: "url" },
    { name: "downloadLabel", label: "Download button text", placeholder: "Download" },
    { name: "downloadTitle", label: "Download tooltip" },
    { name: "trailerUrl", label: "Trailer embed URL", type: "url", hint: "Leave empty to hide the Trailer button" },
    { name: "progress", label: "Progress %", type: "number", min: 0, max: 100 },
    { name: "phases", label: "Phases", hint: "Comma separated: Concept, Blockout, Lighting, Polish" },
    { name: "currentPhase", label: "Current phase" },
    { name: "displayOrder", label: "Display order", type: "number" },
  ],
  sections: [
    { title: "Basics", text: "Name, status and the text shown on the card.", fields: ["title", "slug", "category", "status", "description", "designFocus", "role", "tools"] },
    { title: "Media", text: "Card image and screenshot gallery.", fields: ["thumbnail", "thumbnailAlt", "images"] },
    { title: "Details pane", text: "Rows shown when the details button is opened.", fields: ["detailsLabel", "details"] },
    { title: "Links", text: "Download and trailer buttons.", fields: ["downloadUrl", "downloadLabel", "downloadTitle", "trailerUrl"] },
    { title: "Progress & order", text: "Used by upcoming projects and for sorting.", fields: ["progress", "phases", "currentPhase", "displayOrder"] },
  ],
  searchKeys: ["title", "category", "status", "role"],
  icon: "cube",
  empty: { status: "in-development", progress: 0, displayOrder: 0, detailsLabel: "Design Specs" },
  toForm: (p) => ({
    ...p,
    tools: (p.tools || []).join(", "),
    phases: (p.phases || []).join(", "),
    details: (p.details || []).map((d) => `${d.label}: ${d.value}`).join("\n"),
    images: (p.images || []).map((i) => (i.caption ? `${i.src} | ${i.caption}` : i.src)).join("\n"),
  }),
  toApi: (v) => ({
    ...v,
    progress: v.progress === "" ? 0 : Number(v.progress),
    displayOrder: v.displayOrder === "" ? 0 : Number(v.displayOrder),
    details: splitLines(v.details).map((line) => {
      const at = line.indexOf(":");
      return at === -1 ? { label: line, value: "" } : { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
    }),
    images: splitLines(v.images).map((line) => {
      const [src, ...rest] = line.split("|");
      return { src: src.trim(), caption: rest.join("|").trim() };
    }),
  }),
};

export const qualificationResource = {
  key: "qualifications",
  title: "Education",
  singular: "Qualification",
  columns: [
    { key: "program", label: "Program" },
    { key: "institution", label: "Institution" },
    { key: "status", label: "Status", badge: true },
    { key: "dates", label: "Dates", render: (q) => `${q.startDate || "—"} → ${q.endDate || "Present"}` },
  ],
  fields: [
    { name: "institution", label: "Institution", required: true, maxLength: 120 },
    { name: "program", label: "Program", required: true, maxLength: 160 },
    { name: "credential", label: "Credential", placeholder: "Advanced Diploma" },
    { name: "location", label: "Location" },
    { name: "startDate", label: "Start", placeholder: "Jan 2026" },
    { name: "endDate", label: "End", placeholder: "Dec 2028 (empty = Present)" },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: ["In progress", "Completed", "Planned"].map((s) => ({ value: s, label: s })),
    },
    { name: "displayOrder", label: "Display order", type: "number" },
    { name: "description", label: "Description", type: "textarea", wide: true },
    { name: "courses", label: "Courses (one per line)", type: "textarea", wide: true },
  ],
  sections: [
    { title: "Program", text: "Where and what you studied.", fields: ["institution", "program", "credential", "location"] },
    { title: "Timeline", text: "Dates and current status.", fields: ["startDate", "endDate", "status", "displayOrder"] },
    { title: "Content", text: "Summary and course list.", fields: ["description", "courses"] },
  ],
  searchKeys: ["program", "institution", "status", "credential"],
  icon: "book",
  empty: { status: "In progress", displayOrder: 0 },
  toForm: (q) => ({ ...q, courses: lines(q.courses) }),
  toApi: (v) => ({ ...v, displayOrder: v.displayOrder === "" ? 0 : Number(v.displayOrder) }),
};

export const contactResource = {
  key: "contacts",
  title: "Contacts",
  singular: "Contact channel",
  columns: [
    { key: "label", label: "Label" },
    { key: "type", label: "Type", badge: true },
    { key: "value", label: "Value" },
    { key: "isPrimary", label: "Primary", render: (c) => (c.isPrimary ? "★ Yes" : "—") },
  ],
  fields: [
    { name: "label", label: "Label", required: true, maxLength: 60, placeholder: "Email" },
    {
      name: "type",
      label: "Type",
      type: "select",
      options: ["email", "phone", "location", "website", "social"].map((s) => ({ value: s, label: s })),
    },
    { name: "value", label: "Shown value", required: true, maxLength: 160, placeholder: "name@example.com" },
    { name: "url", label: "Link URL", placeholder: "mailto:name@example.com" },
    { name: "displayOrder", label: "Display order", type: "number" },
    { name: "isPrimary", label: "Primary email (used for “Email the Studio”)", type: "checkbox" },
  ],
  sections: [
    { title: "Channel", text: "Shown in the Contact section of the public site.", fields: ["label", "type", "value", "url", "displayOrder", "isPrimary"] },
  ],
  searchKeys: ["label", "type", "value"],
  icon: "mail",
  empty: { type: "email", isPrimary: false, displayOrder: 0 },
  toForm: (c) => ({ ...c }),
  toApi: (v) => ({ ...v, displayOrder: v.displayOrder === "" ? 0 : Number(v.displayOrder) }),
};

/** Builds clean form values for a resource (all fields present) */
export function formValues(resource, doc) {
  const source = doc ? resource.toForm(doc) : resource.empty;
  const values = {};
  for (const field of resource.fields) {
    const v = source[field.name];
    values[field.name] = field.type === "checkbox" ? Boolean(v) : v ?? "";
  }
  return values;
}

/** Client-side check of required fields and limits before calling the API */
export function validateValues(resource, values) {
  const errors = {};
  for (const field of resource.fields) {
    const v = values[field.name];
    if (field.required && !String(v ?? "").trim()) errors[field.name] = `${field.label} is required`;
    else if (field.maxLength && String(v ?? "").length > field.maxLength)
      errors[field.name] = `${field.label} must be ${field.maxLength} characters or less`;
    else if (field.type === "number" && v !== "" && Number.isNaN(Number(v))) errors[field.name] = "Enter a number";
    else if (field.type === "number" && v !== "" && field.min !== undefined && (Number(v) < field.min || Number(v) > field.max))
      errors[field.name] = `Enter a value from ${field.min} to ${field.max}`;
  }
  return errors;
}
