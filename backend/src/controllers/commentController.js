import { Comment, Task, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Adds a new comment to a task.
 * @route POST /api/v1/comments
 * @access Private
 */
export const addComment = async (req, res, next) => {
  try {
    const { task_id, comment } = req.body;

    // 1. Verify parent task exists
    const task = await Task.findByPk(task_id);
    if (!task) {
      throw new ApiError(404, "Task not found.");
    }

    // 2. Create Comment
    const newComment = await Comment.create({
      task_id,
      user_id: req.user.id, // Set from authMiddleware
      comment,
    });

    // Fetch comment with author properties to return to frontend
    const commentWithAuthor = await Comment.findByPk(newComment.id, {
      include: [
        { model: User, as: "author", attributes: ["id", "name", "email", "avatar"] },
      ],
    });

    return res
      .status(201)
      .json(new ApiResponse(201, commentWithAuthor, "Comment added successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves all comments for a specific task.
 * @route GET /api/v1/comments
 * @access Private
 */
export const getCommentsByTask = async (req, res, next) => {
  try {
    const { task_id } = req.query;

    if (!task_id) {
      throw new ApiError(400, "task_id is required as a query parameter.");
    }

    const comments = await Comment.findAll({
      where: { task_id },
      include: [
        { model: User, as: "author", attributes: ["id", "name", "email", "avatar"] },
      ],
      order: [["createdAt", "ASC"]], // Oldest comments first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, comments, "Comments retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a task comment.
 * @route DELETE /api/v1/comments/:id
 * @access Private
 */
export const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const commentRecord = await Comment.findByPk(id);
    if (!commentRecord) {
      throw new ApiError(404, "Comment not found.");
    }

    // Authorization: Only the author, a PM, or an Admin can delete comments
    const isAuthor = commentRecord.user_id === req.user.id;
    const isAdminOrPM = req.user.role === "admin" || req.user.role === "manager";

    if (!isAuthor && !isAdminOrPM) {
      throw new ApiError(403, "You do not have permission to delete this comment.");
    }

    await commentRecord.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Comment deleted successfully."));
  } catch (error) {
    next(error);
  }
};
