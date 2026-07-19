import { ProgressLog, Project, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Submits a developer's daily progress log.
 * @route POST /api/v1/progress-logs
 * @access Private
 */
export const submitProgressLog = async (req, res, next) => {
  try {
    const { project_id, date, hours_worked, tasks_completed, bugs_fixed, bugs_created, comments } = req.body;

    // Verify project exists if project_id is provided
    if (project_id) {
      const project = await Project.findByPk(project_id);
      if (!project) {
        throw new ApiError(404, "Project not found.");
      }
    }

    const log = await ProgressLog.create({
      developer_id: req.user.id, // Current authenticated user
      project_id,
      date: date || new Date().toISOString().split("T")[0],
      hours_worked: hours_worked !== undefined ? Number(hours_worked) : 8,
      tasks_completed: tasks_completed !== undefined ? Number(tasks_completed) : 0,
      bugs_fixed: bugs_fixed !== undefined ? Number(bugs_fixed) : 0,
      bugs_created: bugs_created !== undefined ? Number(bugs_created) : 0,
      comments,
    });

    const logWithDeveloper = await ProgressLog.findByPk(log.id, {
      include: [
        { model: User, as: "developer", attributes: ["id", "name", "email", "avatar", "role"] },
      ],
    });

    return res
      .status(201)
      .json(new ApiResponse(201, logWithDeveloper, "Daily progress log submitted successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves progress logs filterable by project or developer.
 * @route GET /api/v1/progress-logs
 * @access Private
 */
export const getProgressLogs = async (req, res, next) => {
  try {
    const { project_id, developer_id } = req.query;

    const filter = {};
    if (project_id) filter.project_id = project_id;
    if (developer_id) filter.developer_id = developer_id;

    const logs = await ProgressLog.findAll({
      where: filter,
      include: [
        { model: User, as: "developer", attributes: ["id", "name", "email", "avatar", "role"] },
      ],
      order: [["date", "DESC"], ["createdAt", "DESC"]], // Latest logs first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, logs, "Progress logs retrieved successfully."));
  } catch (error) {
    next(error);
  }
};
