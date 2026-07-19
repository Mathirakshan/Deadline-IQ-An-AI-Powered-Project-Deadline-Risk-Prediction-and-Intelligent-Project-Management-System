import { Attachment, Task, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Registers an attachment record for a task.
 * @route POST /api/v1/attachments
 * @access Private
 */
export const addAttachment = async (req, res, next) => {
  try {
    const { task_id, file_name, file_path, file_size } = req.body;

    // 1. Verify parent task exists
    const task = await Task.findByPk(task_id);
    if (!task) {
      throw new ApiError(404, "Task not found.");
    }

    // 2. Register Attachment row
    const attachment = await Attachment.create({
      task_id,
      file_name,
      file_path,
      file_size,
      uploaded_by: req.user.id, // Authenticated user
    });

    const attachmentWithUploader = await Attachment.findByPk(attachment.id, {
      include: [
        { model: User, as: "uploader", attributes: ["id", "name", "email", "avatar"] },
      ],
    });

    return res
      .status(201)
      .json(new ApiResponse(201, attachmentWithUploader, "Attachment uploaded successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves all attachments for a specific task.
 * @route GET /api/v1/attachments
 * @access Private
 */
export const getAttachmentsByTask = async (req, res, next) => {
  try {
    const { task_id } = req.query;

    if (!task_id) {
      throw new ApiError(400, "task_id is required as a query parameter.");
    }

    const attachments = await Attachment.findAll({
      where: { task_id },
      include: [
        { model: User, as: "uploader", attributes: ["id", "name", "email", "avatar"] },
      ],
      order: [["uploaded_at", "DESC"]], // Show newest attachments first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, attachments, "Attachments retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a task attachment.
 * @route DELETE /api/v1/attachments/:id
 * @access Private
 */
export const deleteAttachment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const attachment = await Attachment.findByPk(id);
    if (!attachment) {
      throw new ApiError(404, "Attachment not found.");
    }

    // Authorization checks: Only the uploader, a PM, or an Admin can delete attachments
    const isUploader = attachment.uploaded_by === req.user.id;
    const isAdminOrPM = req.user.role === "admin" || req.user.role === "manager";

    if (!isUploader && !isAdminOrPM) {
      throw new ApiError(403, "You do not have permission to delete this attachment.");
    }

    await attachment.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Attachment deleted successfully."));
  } catch (error) {
    next(error);
  }
};
