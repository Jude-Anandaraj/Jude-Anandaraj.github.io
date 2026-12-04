import { Router } from "express";
import { adminStats } from "../controllers/statsController.js";
import { downloadInsights } from "../controllers/downloadController.js";
import { playInsights } from "../controllers/playController.js";
import authenticate from "../middleware/authenticate.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";

const router = Router();

router.get("/stats", authenticate, authorizeAdmin, adminStats);
router.get("/downloads", authenticate, authorizeAdmin, downloadInsights);
router.get("/plays", authenticate, authorizeAdmin, playInsights);

export default router;
