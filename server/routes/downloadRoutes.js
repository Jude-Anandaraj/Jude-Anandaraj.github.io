import { Router } from "express";
import { downloadGame, downloadModel } from "../controllers/downloadController.js";
import { myDownloads } from "../controllers/profileController.js";
import authenticate from "../middleware/authenticate.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();

// Downloads are for signed-in accounts only (user or admin). Guests get 401.
router.get("/game/:id", validateObjectId, authenticate, downloadGame);
router.get("/model", authenticate, downloadModel);
router.get("/mine", authenticate, myDownloads); // the member's own history (profile page)

export default router;
