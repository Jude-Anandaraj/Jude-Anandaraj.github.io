import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import validateObjectId from "../middleware/validateObjectId.js";
import optionalAuth from "../middleware/optionalAuth.js";

const adminOnly = [authenticate, authorizeAdmin];

/**
 * Standard routes for one collection:
 *   GET    /        list      (public, or admin-only when publicRead is false)
 *   GET    /:id     read
 *   POST   /        create    (admin)
 *   PUT    /:id     update    (admin)
 *   DELETE /:id     delete    (admin)
 * There is deliberately no "DELETE /" (no bulk delete).
 */
export default function resourceRouter(controller, { publicRead = true } = {}) {
  const router = Router();
  // Public reads still note who is signed in (req.user) so a controller can show more to the admin
  const readGuard = publicRead ? [optionalAuth] : adminOnly;

  router.get("/", ...readGuard, controller.list);
  router.post("/", ...adminOnly, controller.create);
  router.get("/:id", validateObjectId, ...readGuard, controller.read);
  router.put("/:id", validateObjectId, ...adminOnly, controller.update);
  router.delete("/:id", validateObjectId, ...adminOnly, controller.remove);

  return router;
}
