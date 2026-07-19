import { Notification, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Creates and saves a notification for a user.
 * @route POST /api/v1/notifications
 * @access Private
 */
export const addNotification = async (req, res, next) => {
  try {
    const { user_id, title, type, project_id } = req.body;

    // Verify recipient user exists
    const userObj = await User.findByPk(user_id);
    if (!userObj) {
      throw new ApiError(404, "Recipient user not found.");
    }

    const notification = await Notification.create({
      user_id,
      title,
      type,
      project_id,
    });

    return res
      .status(201)
      .json(new ApiResponse(201, notification, "Notification created successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Fetches all notifications for the logged-in user.
 * @route GET /api/v1/notifications
 * @access Private
 */
export const getUserNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.findAll({
      where: { user_id: req.user.id },
      order: [["createdAt", "DESC"]], // Show latest notifications first
    });

    return res
      .status(200)
      .json(new ApiResponse(200, notifications, "User notifications retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Marks a single notification as read.
 * @route PATCH /api/v1/notifications/:id/read
 * @access Private
 */
export const markRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!notification) {
      throw new ApiError(404, "Notification not found.");
    }

    notification.read = true;
    await notification.save();

    return res
      .status(200)
      .json(new ApiResponse(200, notification, "Notification marked as read."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Marks all notifications of the current user as read.
 * @route PATCH /api/v1/notifications/read-all
 * @access Private
 */
export const markAllRead = async (req, res, next) => {
  try {
    await Notification.update(
      { read: true },
      { where: { user_id: req.user.id, read: false } }
    );

    return res
      .status(200)
      .json(new ApiResponse(200, null, "All notifications marked as read."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes all notifications for the current user.
 * @route DELETE /api/v1/notifications
 * @access Private
 */
export const clearNotifications = async (req, res, next) => {
  try {
    await Notification.destroy({
      where: { user_id: req.user.id },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Notification inbox cleared."));
  } catch (error) {
    next(error);
  }
};
