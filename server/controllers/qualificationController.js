import Qualification from "../models/Qualification.js";
import crudFactory from "./crudFactory.js";

function prepare(data) {
  const out = { ...data };
  // Courses can come as an array or as one course per line
  if (out.courses !== undefined && !Array.isArray(out.courses)) {
    out.courses = String(out.courses)
      .split(/\r?\n/)
      .map((c) => c.trim())
      .filter(Boolean);
  }
  if (out.displayOrder !== undefined && out.displayOrder !== "") out.displayOrder = Number(out.displayOrder);
  return out;
}

const qualificationController = crudFactory(Qualification, {
  name: "Qualification",
  fields: [
    "institution",
    "program",
    "credential",
    "location",
    "startDate",
    "endDate",
    "status",
    "description",
    "courses",
    "displayOrder",
  ],
  sort: { displayOrder: 1, createdAt: 1 },
  prepare,
});

export default qualificationController;
