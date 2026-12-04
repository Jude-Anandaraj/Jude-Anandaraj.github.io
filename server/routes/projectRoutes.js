import projectController from "../controllers/projectController.js";
import resourceRouter from "./resourceRouter.js";

// Everyone can read projects; only the admin can create, update and delete.
export default resourceRouter(projectController);
