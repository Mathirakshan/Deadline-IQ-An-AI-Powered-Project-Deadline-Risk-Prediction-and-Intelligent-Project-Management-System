import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  addComment,
  getCommentsByTask,
  deleteComment,
} from "../controllers/commentController.js";

const router = Router();

// Protect all comment routes
router.use(authMiddleware);

router.route("/")
  .post(addComment) // Authenticated users can comment
  .get(getCommentsByTask); // Fetch task comments via GET /api/v1/comments?task_id=<id>

router.route("/:id")
  .delete(deleteComment); // Comment author, PM, or Admin can delete

export default router;
