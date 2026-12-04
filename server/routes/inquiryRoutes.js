import { Router } from "express";
import { inquiryController } from "../controllers/contactController.js";
import authenticate from "../middleware/authenticate.js";
import authorizeAdmin from "../middleware/authorizeAdmin.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
const adminOnly = [authenticate, authorizeAdmin];

// Anyone can send a message with the contact form
router.post("/", inquiryController.submit);

// Messages are private: only the admin can list, read, update and delete them
router.get("/", ...adminOnly, inquiryController.list);
router.get("/:id", validateObjectId, ...adminOnly, inquiryController.read);
router.put("/:id", validateObjectId, ...adminOnly, inquiryController.update);
router.delete("/:id", validateObjectId, ...adminOnly, inquiryController.remove);

export default router;
