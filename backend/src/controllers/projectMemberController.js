import { Project, User, ProjectMember } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Assigns a user to a project with a specific project role.
 * @route POST /api/v1/projects/:id/members
 * @access Private (PM or Admin)
 */
export const addProjectMember = async (req, res, next) => {
  try {
    const { id: project_id } = req.params;
    const { user_id, project_role } = req.body;

    // 1. Verify project exists
    const project = await Project.findByPk(project_id);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // 2. Verify user exists
    const user = await User.findByPk(user_id);
    if (!user) {
      throw new ApiError(404, "User not found.");
    }

    // 3. Create or update association
    const [member, created] = await ProjectMember.findOrCreate({
      where: { project_id, user_id },
      defaults: { project_role: project_role || "Developer" },
    });

    if (!created) {
      // If already assigned, update the role
      member.project_role = project_role || "Developer";
      await member.save();
    }

    return res
      .status(created ? 201 : 200)
      .json(
        new ApiResponse(
          created ? 201 : 200,
          member,
          created ? "Member assigned successfully." : "Member project role updated successfully."
        )
      );
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves all team members assigned to a project.
 * @route GET /api/v1/projects/:id/members
 * @access Private
 */
export const getProjectMembers = async (req, res, next) => {
  try {
    const { id: project_id } = req.params;

    const project = await Project.findByPk(project_id);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // Fetch members using association
    const members = await ProjectMember.findAll({
      where: { project_id },
      include: [
        { model: User, as: "user", attributes: ["id", "name", "email", "role", "avatar"] },
      ],
    });

    return res
      .status(200)
      .json(new ApiResponse(200, members, "Project members retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Removes a user assignment from a project.
 * @route DELETE /api/v1/projects/:id/members/:userId
 * @access Private (PM or Admin)
 */
export const removeProjectMember = async (req, res, next) => {
  try {
    const { id: project_id, userId: user_id } = req.params;

    const assignment = await ProjectMember.findOne({
      where: { project_id, user_id },
    });

    if (!assignment) {
      throw new ApiError(404, "Member assignment not found for this project.");
    }

    await assignment.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Member removed from project successfully."));
  } catch (error) {
    next(error);
  }
};
