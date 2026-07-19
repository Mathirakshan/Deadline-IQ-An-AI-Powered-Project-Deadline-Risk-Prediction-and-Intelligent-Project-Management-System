import { Project, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Creates a new project in the database.
 * @route POST /api/v1/projects
 * @access Private (PM or Admin)
 */
export const createProject = async (req, res, next) => {
  try {
    const {
      project_name,
      description,
      client_name,
      manager_id,
      budget,
      priority,
      status,
      start_date,
      deadline,
    } = req.body;

    // 1. Verify manager exists in system
    const manager = await User.findByPk(manager_id);
    if (!manager) {
      throw new ApiError(404, "Selected Project Manager does not exist.");
    }

    // 2. Create the project
    const project = await Project.create({
      project_name,
      description,
      client_name,
      manager_id,
      budget,
      priority,
      status,
      start_date,
      deadline,
      created_by: req.user.id, // Set from authMiddleware
    });

    return res
      .status(201)
      .json(new ApiResponse(201, project, "Project created successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves all projects, optionally filtered by status and archive state.
 * @route GET /api/v1/projects
 * @access Private
 */
export const getAllProjects = async (req, res, next) => {
  try {
    const { status, is_archived } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (is_archived !== undefined) {
      filter.is_archived = is_archived === "true";
    }

    const projects = await Project.findAll({
      where: filter,
      include: [
        { model: User, as: "manager", attributes: ["id", "name", "email", "role"] },
        { model: User, as: "creator", attributes: ["id", "name", "email", "role"] },
        {
          model: User,
          as: "members",
          attributes: ["id", "name", "email", "role", "avatar"],
          through: { attributes: ["project_role"] },
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res
      .status(200)
      .json(new ApiResponse(200, projects, "Projects retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves details of a single project.
 * @route GET /api/v1/projects/:id
 * @access Private
 */
export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id, {
      include: [
        { model: User, as: "manager", attributes: ["id", "name", "email", "role"] },
        { model: User, as: "creator", attributes: ["id", "name", "email", "role"] },
        {
          model: User,
          as: "members",
          attributes: ["id", "name", "email", "role", "avatar"],
          through: { attributes: ["project_role"] },
        },
      ],
    });

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, project, "Project details retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Updates project configuration.
 * @route PUT /api/v1/projects/:id
 * @access Private (PM or Admin)
 */
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      project_name,
      description,
      client_name,
      manager_id,
      budget,
      priority,
      status,
      progress,
      start_date,
      deadline,
      risk_score,
      risk_level,
      is_archived,
    } = req.body;

    const project = await Project.findByPk(id);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // If changing manager, verify new manager exists
    if (manager_id && manager_id !== project.manager_id) {
      const manager = await User.findByPk(manager_id);
      if (!manager) {
        throw new ApiError(404, "New Project Manager not found.");
      }
    }

    // Update columns
    await project.update({
      project_name,
      description,
      client_name,
      manager_id,
      budget,
      priority,
      status,
      progress,
      start_date,
      deadline,
      risk_score,
      risk_level,
      is_archived,
    });

    return res
      .status(200)
      .json(new ApiResponse(200, project, "Project updated successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a project from the database.
 * @route DELETE /api/v1/projects/:id
 * @access Private (Admin only)
 */
export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    await project.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Project deleted successfully."));
  } catch (error) {
    next(error);
  }
};
