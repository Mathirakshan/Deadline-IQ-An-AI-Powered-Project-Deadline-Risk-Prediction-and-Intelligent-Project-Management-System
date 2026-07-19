import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { roleMiddleware } from "../middleware/roleMiddleware.js";
import {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask,
} from "../controllers/taskController.js";

const router = Router();

// Protect all task routes
router.use(authMiddleware);

router.route("/")
  .post(roleMiddleware("admin", "manager"), createTask) // PMs and Admins can create tasks
  .get(getTasksByProject); // Query project tasks via GET /api/v1/tasks?project_id=<id>

router.route("/:id")
  .get(getTaskById) // View single task
  .put(updateTask) // All team members can update status and actual hours of tasks
  .delete(roleMiddleware("admin", "manager"), deleteTask); // Only PMs and Admins can delete tasks

export default router;
