import qualificationController from "../controllers/qualificationController.js";
import resourceRouter from "./resourceRouter.js";

// Everyone can read qualifications; only the admin can create, update and delete.
export default resourceRouter(qualificationController);
