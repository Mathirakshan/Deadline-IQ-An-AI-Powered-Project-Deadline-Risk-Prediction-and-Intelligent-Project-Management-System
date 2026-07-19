import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  createPrediction,
  getPredictionsByProject,
  getLatestPrediction,
} from "../controllers/aiPredictionController.js";

const router = Router();

// Protect all prediction routes
router.use(authMiddleware);

router.route("/")
  .post(createPrediction) // Persist prediction results
  .get(getPredictionsByProject); // Fetch historical runs via GET /api/v1/predictions?project_id=<id>

router.route("/latest")
  .get(getLatestPrediction); // Fetch single latest run via GET /api/v1/predictions/latest?project_id=<id>

export default router;
