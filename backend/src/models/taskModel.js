import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";

const Task = sequelize.define(
  "Task",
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
    assigned_to: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Task title cannot be empty" },
        len: { args: [3, 150], msg: "Task title must be between 3 and 150 characters" },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    priority: {
      type: DataTypes.ENUM("Low", "Medium", "High", "Critical"),
      defaultValue: "Medium",
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("Todo", "In Progress", "Testing", "Completed"),
      defaultValue: "Todo",
      allowNull: false,
    },
    estimated_hours: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: "Estimated hours cannot be negative" },
      },
    },
    actual_hours: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: "Actual hours cannot be negative" },
      },
    },
    start_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completion_percent: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: "Completion percentage cannot be less than 0%" },
        max: { args: [100], msg: "Completion percentage cannot exceed 100%" },
      },
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
  },
  {
    timestamps: true,
    hooks: {
      beforeSave: async (task) => {
        // Automatically sync completion percentage and completed_at based on status
        if (task.status === "Completed") {
          task.completion_percent = 100;
          if (!task.completed_at) {
            task.completed_at = new Date();
          }
        } else {
          if (task.status === "Todo") {
            task.completion_percent = 0;
          }
          task.completed_at = null;
        }
      },
    },
  }
);

// Define Associations
Task.belongsTo(Project, { foreignKey: "project_id", as: "project" });
Task.belongsTo(User, { foreignKey: "assigned_to", as: "assignee" });
Task.belongsTo(User, { foreignKey: "created_by", as: "creator" });

Project.hasMany(Task, { foreignKey: "project_id", as: "tasks", onDelete: "CASCADE" });
User.hasMany(Task, { foreignKey: "assigned_to", as: "assignedTasks", onDelete: "SET NULL" });
User.hasMany(Task, { foreignKey: "created_by", as: "createdTasks", onDelete: "SET NULL" });

export { Task };
