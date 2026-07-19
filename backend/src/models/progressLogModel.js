import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";

const ProgressLog = sequelize.define(
  "ProgressLog",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    developer_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    project_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Projects",
        key: "id",
      },
    },
    date: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW,
      allowNull: false,
    },
    hours_worked: {
      type: DataTypes.INTEGER,
      defaultValue: 8,
      allowNull: false,
      validate: {
        min: { args: [0], msg: "Hours worked cannot be negative" },
        max: { args: [24], msg: "Hours worked cannot exceed 24 in a single day" },
      },
    },
    tasks_completed: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: { min: { args: [0], msg: "Tasks completed count cannot be negative" } },
    },
    bugs_fixed: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: { min: { args: [0], msg: "Bugs fixed count cannot be negative" } },
    },
    bugs_created: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: { min: { args: [0], msg: "Bugs created count cannot be negative" } },
    },
    comments: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "ProgressLogs",
  }
);

// Define Associations
ProgressLog.belongsTo(User, { foreignKey: "developer_id", as: "developer" });
ProgressLog.belongsTo(Project, { foreignKey: "project_id", as: "project" });

User.hasMany(ProgressLog, { foreignKey: "developer_id", as: "progressLogs", onDelete: "CASCADE" });
Project.hasMany(ProgressLog, { foreignKey: "project_id", as: "progressLogs", onDelete: "CASCADE" });

export { ProgressLog };
