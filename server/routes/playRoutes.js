import express, { Router } from "express";
import { pingPlay, startPlay } from "../controllers/playController.js";
import optionalAuth from "../middleware/optionalAuth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();

// The game page sends text/plain so its check-ins need no CORS preflight
router.use(express.text({ type: "text/plain", limit: "1kb" }));

// Anyone can play a browser game; a signed-in member is linked to the play
router.post("/", optionalAuth, startPlay);
router.post("/:id/ping", validateObjectId, pingPlay);

export default router;
