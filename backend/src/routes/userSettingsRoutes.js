import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getUserSettings,
  updateUserSettings,
} from "../controllers/userSettingsController.js";

const router = Router();

// Protect all settings routes
router.use(authMiddleware);

router.route("/")
  .get(getUserSettings) // Fetch settings preferences
  .put(updateUserSettings); // Update settings preferences

export default router;
