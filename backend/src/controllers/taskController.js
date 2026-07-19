import { Task, Project, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Creates a new task under a specific project.
 * @route POST /api/v1/tasks
 * @access Private (PM or Admin)
 */
export const createTask = async (req, res, next) => {
  try {
    const {
      project_id,
      assigned_to,
      title,
      description,
      priority,
      status,
      estimated_hours,
      start_date,
      due_date,
    } = req.body;

    // 1. Verify project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      throw new ApiError(404, "Parent project not found.");
    }

    // 2. Verify assignee exists if provided
    if (assigned_to) {
      const assignee = await User.findByPk(assigned_to);
      if (!assignee) {
        throw new ApiError(404, "Assigned user not found.");
      }
    }

    // 3. Create Task (lifecyle hooks in model handle status validations)
    const task = await Task.create({
      project_id,
      assigned_to,
      title,
      description,
      priority,
      status,
      estimated_hours,
      start_date,
      due_date,
      created_by: req.user.id,
    });

    return res
      .status(201)
      .json(new ApiResponse(201, task, "Task created successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves all tasks for a specific project.
 * @route GET /api/v1/tasks
 * @access Private
 */
export const getTasksByProject = async (req, res, next) => {
  try {
    const { project_id, assigned_to, status } = req.query;

    if (!project_id) {
      throw new ApiError(400, "project_id is required as a query parameter.");
    }

    const filter = { project_id };
    if (assigned_to) filter.assigned_to = assigned_to;
    if (status) filter.status = status;

    const tasks = await Task.findAll({
      where: filter,
      include: [
        { model: User, as: "assignee", attributes: ["id", "name", "email", "avatar"] },
        { model: User, as: "creator", attributes: ["id", "name", "email"] },
      ],
      order: [["createdAt", "ASC"]],
    });

    return res
      .status(200)
      .json(new ApiResponse(200, tasks, "Project tasks retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves a single task's details.
 * @route GET /api/v1/tasks/:id
 * @access Private
 */
export const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await Task.findByPk(id, {
      include: [
        { model: User, as: "assignee", attributes: ["id", "name", "email", "avatar"] },
        { model: User, as: "creator", attributes: ["id", "name", "email"] },
      ],
    });

    if (!task) {
      throw new ApiError(404, "Task not found.");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, task, "Task details retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Updates details, hours, or status of a task.
 * @route PUT /api/v1/tasks/:id
 * @access Private
 */
export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      assigned_to,
      title,
      description,
      priority,
      status,
      estimated_hours,
      actual_hours,
      start_date,
      due_date,
      completion_percent,
    } = req.body;

    const task = await Task.findByPk(id);
    if (!task) {
      throw new ApiError(404, "Task not found.");
    }

    // Verify new assignee exists if being updated
    if (assigned_to && assigned_to !== task.assigned_to) {
      const assignee = await User.findByPk(assigned_to);
      if (!assignee) {
        throw new ApiError(404, "Assigned user not found.");
      }
    }

    // Update
    await task.update({
      assigned_to,
      title,
      description,
      priority,
      status,
      estimated_hours,
      actual_hours,
      start_date,
      due_date,
      completion_percent,
    });

    return res
      .status(200)
      .json(new ApiResponse(200, task, "Task updated successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a task from database.
 * @route DELETE /api/v1/tasks/:id
 * @access Private (PM or Admin only)
 */
export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await Task.findByPk(id);
    if (!task) {
      throw new ApiError(404, "Task not found.");
    }

    await task.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Task deleted successfully."));
  } catch (error) {
    next(error);
  }
};
