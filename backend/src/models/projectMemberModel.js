import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";

const ProjectMember = sequelize.define(
  "ProjectMember",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    project_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Projects",
        key: "id",
      },
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    project_role: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "Developer",
      validate: {
        notEmpty: { msg: "Project role cannot be empty" },
      },
    },
    joined_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
    },
  },
  {
    timestamps: false, // Using joined_at instead of general createdAt/updatedAt
    indexes: [
      {
        unique: true,
        fields: ["project_id", "user_id"],
        name: "unique_project_member_constraint",
      },
    ],
  }
);

// Define Associations
Project.belongsToMany(User, {
  through: ProjectMember,
  foreignKey: "project_id",
  otherKey: "user_id",
  as: "members",
});

User.belongsToMany(Project, {
  through: ProjectMember,
  foreignKey: "user_id",
  otherKey: "project_id",
  as: "memberProjects",
});

// Direct relations to junction model (optional but helpful for querying attributes directly)
ProjectMember.belongsTo(Project, { foreignKey: "project_id", as: "project" });
ProjectMember.belongsTo(User, { foreignKey: "user_id", as: "user" });
Project.hasMany(ProjectMember, { foreignKey: "project_id", as: "projectAssignments" });
User.hasMany(ProjectMember, { foreignKey: "user_id", as: "userAssignments" });

export { ProjectMember };
