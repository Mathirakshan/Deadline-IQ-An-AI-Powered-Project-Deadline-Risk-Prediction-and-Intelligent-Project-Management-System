import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { roleMiddleware } from "../middleware/roleMiddleware.js";
import {
  createProject,
  getAllProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";
import {
  addProjectMember,
  getProjectMembers,
  removeProjectMember,
} from "../controllers/projectMemberController.js";

const router = Router();

// Apply authentication middleware to all routes in this router
router.use(authMiddleware);

router.route("/")
  .post(roleMiddleware("admin", "manager"), createProject) // PMs and Admins can create
  .get(getAllProjects); // All authenticated users can view

router.route("/:id")
  .get(getProjectById) // View single project details
  .put(roleMiddleware("admin", "manager"), updateProject) // PMs and Admins can update
  .delete(roleMiddleware("admin"), deleteProject); // Only Admins can delete

// Project Members sub-resource routes
router.route("/:id/members")
  .post(roleMiddleware("admin", "manager"), addProjectMember) // PMs and Admins can assign members
  .get(getProjectMembers); // Authenticated users can list members

router.route("/:id/members/:userId")
  .delete(roleMiddleware("admin", "manager"), removeProjectMember); // PMs and Admins can remove members

export default router;
