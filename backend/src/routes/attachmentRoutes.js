import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  addAttachment,
  getAttachmentsByTask,
  deleteAttachment,
} from "../controllers/attachmentController.js";

const router = Router();

// Protect all attachment routes
router.use(authMiddleware);

router.route("/")
  .post(addAttachment) // Register file metadata
  .get(getAttachmentsByTask); // Fetch task attachments via GET /api/v1/attachments?task_id=<id>

router.route("/:id")
  .delete(deleteAttachment); // Uploader, PM, or Admin can delete

export default router;
