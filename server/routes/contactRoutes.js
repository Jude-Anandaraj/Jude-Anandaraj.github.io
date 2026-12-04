import { contactController } from "../controllers/contactController.js";
import resourceRouter from "./resourceRouter.js";

// Public contact channels: everyone can read; only the admin can create, update and delete.
export default resourceRouter(contactController);
