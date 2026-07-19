import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  addNotification,
  getUserNotifications,
  markRead,
  markAllRead,
  clearNotifications,
} from "../controllers/notificationController.js";

const router = Router();

// Protect all notification routes
router.use(authMiddleware);

router.route("/")
  .post(addNotification) // Admins or system routines can post notification logs
  .get(getUserNotifications) // Fetch user's notification list
  .delete(clearNotifications); // Clear user's notification inbox

router.route("/read-all")
  .patch(markAllRead); // Bulk mark all unread to read status

router.route("/:id/read")
  .patch(markRead); // Mark specific item as read status

export default router;
