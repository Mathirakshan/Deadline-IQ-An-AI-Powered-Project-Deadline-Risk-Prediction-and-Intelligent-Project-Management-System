import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { roleMiddleware } from "../middleware/roleMiddleware.js";
import {
  createReport,
  getReportsByProject,
  deleteReport,
} from "../controllers/reportController.js";

const router = Router();

// Protect all report routes
router.use(authMiddleware);

router.route("/")
  .post(roleMiddleware("admin", "manager"), createReport) // PMs and Admins can save reports
  .get(getReportsByProject); // Fetch reports via GET /api/v1/reports?project_id=<id>

router.route("/:id")
  .delete(roleMiddleware("admin", "manager"), deleteReport); // PMs and Admins can delete reports

export default router;
