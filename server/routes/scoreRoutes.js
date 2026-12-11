import express, { Router } from "express";
import { getBoard, getMine, getOverview, removeEntry, submitScore } from "../controllers/scoreController.js";
import authenticate from "../middleware/authenticate.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import optionalAuth from "../middleware/optionalAuth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();

// The game pages may send text/plain bodies
router.use(express.text({ type: "text/plain", limit: "1kb" }));

router.get("/", optionalAuth, getOverview); // every board with its top three
router.get("/me", authenticate, getMine); // the member's own places
router.post("/", authenticate, submitScore); // a finished run (members only)
router.delete("/entry/:id", authenticate, authorizeAdmin, validateObjectId, removeEntry);
router.get("/:board", optionalAuth, getBoard); // one full board

export default router;
