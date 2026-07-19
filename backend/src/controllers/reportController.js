import { Report, Project } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Saves a newly generated project report.
 * @route POST /api/v1/reports
 * @access Private (PM or Admin only)
 */
export const createReport = async (req, res, next) => {
  try {
    const { project_id, report_type, report_data } = req.body;

    // Verify project exists if project_id is provided
    if (project_id) {
      const project = await Project.findByPk(project_id);
      if (!project) {
        throw new ApiError(404, "Project not found.");
      }
    }

    const report = await Report.create({
      project_id,
      report_type,
      report_data,
      generated_by: req.user.id, // Current authenticated user
    });

    return res
      .status(201)
      .json(new ApiResponse(201, report, "Report saved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves reports for a project.
 * @route GET /api/v1/reports
 * @access Private
 */
export const getReportsByProject = async (req, res, next) => {
  try {
    const { project_id } = req.query;

    const filter = {};
    if (project_id) filter.project_id = project_id;

    const reports = await Report.findAll({
      where: filter,
      order: [["generated_at", "DESC"]], // Latest first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, reports, "Reports retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a report record from database.
 * @route DELETE /api/v1/reports/:id
 * @access Private (PM or Admin only)
 */
export const deleteReport = async (req, res, next) => {
  try {
    const { id } = req.params;

    const report = await Report.findByPk(id);
    if (!report) {
      throw new ApiError(404, "Report not found.");
    }

    await report.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Report deleted successfully."));
  } catch (error) {
    next(error);
  }
};
