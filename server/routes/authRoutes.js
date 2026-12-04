import { Router } from "express";
import { checkEmail, me, signin, signout, signup } from "../controllers/authController.js";
import authenticate from "../middleware/authenticate.js";
import { changePassword, updateProfile } from "../controllers/profileController.js";

const router = Router();

router.post("/signup", signup); // create a regular user account
router.post("/check-email", checkEmail); // live "Email already exists" check on the Sign Up form
router.post("/signin", signin); // professor's required route
router.get("/signout", signout); // professor's required route
router.get("/me", authenticate, me); // restore the session after a page refresh
router.put("/me", authenticate, updateProfile); // profile: change name / email
router.put("/me/password", authenticate, changePassword); // profile: change password

export default router;
