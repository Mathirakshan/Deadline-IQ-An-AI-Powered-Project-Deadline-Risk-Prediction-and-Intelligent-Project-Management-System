import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  submitProgressLog,
  getProgressLogs,
} from "../controllers/progressLogController.js";

const router = Router();

// Protect all progress log routes
router.use(authMiddleware);

router.route("/")
  .post(submitProgressLog) // Submit daily log sheet
  .get(getProgressLogs); // Fetch logs via GET /api/v1/progress-logs?project_id=<id>

export default router;
