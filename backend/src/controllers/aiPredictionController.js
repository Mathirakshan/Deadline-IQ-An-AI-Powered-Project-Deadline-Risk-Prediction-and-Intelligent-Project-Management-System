import { AIPrediction, Project } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Persists a newly calculated AI risk prediction.
 * @route POST /api/v1/predictions
 * @access Private
 */
export const createPrediction = async (req, res, next) => {
  try {
    const {
      project_id,
      risk_score,
      risk_level,
      predicted_delay_days,
      risk_factors,
      recommendations,
    } = req.body;

    // 1. Verify project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // 2. Insert record
    const prediction = await AIPrediction.create({
      project_id,
      risk_score,
      risk_level,
      predicted_delay_days,
      risk_factors: risk_factors || [],
      recommendations: recommendations || [],
    });

    // Optionally update the project's direct risk attributes for quick querying
    project.risk_score = risk_score;
    project.risk_level = risk_level;
    await project.save();

    return res
      .status(201)
      .json(new ApiResponse(201, prediction, "AI Risk Prediction saved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves historical AI predictions for a project (useful for trend charts).
 * @route GET /api/v1/predictions
 * @access Private
 */
export const getPredictionsByProject = async (req, res, next) => {
  try {
    const { project_id } = req.query;

    if (!project_id) {
      throw new ApiError(400, "project_id query parameter is required.");
    }

    const predictions = await AIPrediction.findAll({
      where: { project_id },
      order: [["prediction_date", "DESC"]], // Newest predictions first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, predictions, "Project prediction history retrieved."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves the latest prediction details for a project.
 * @route GET /api/v1/predictions/latest
 * @access Private
 */
export const getLatestPrediction = async (req, res, next) => {
  try {
    const { project_id } = req.query;

    if (!project_id) {
      throw new ApiError(400, "project_id query parameter is required.");
    }

    const latest = await AIPrediction.findOne({
      where: { project_id },
      order: [["prediction_date", "DESC"]],
    });

    if (!latest) {
      return res
        .status(200)
        .json(new ApiResponse(200, null, "No predictions found for this project."));
    }

    return res
      .status(200)
      .json(new ApiResponse(200, latest, "Latest prediction retrieved."));
  } catch (error) {
    next(error);
  }
};
