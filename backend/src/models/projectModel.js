import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";

const Project = sequelize.define(
  "Project",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    project_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Project name cannot be empty" },
        len: { args: [3, 100], msg: "Project name must be between 3 and 100 characters" },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    client_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Client name cannot be empty" },
      },
    },
    manager_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    budget: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.0,
      validate: {
        isDecimal: { msg: "Budget must be a valid number" },
        min: { args: [0], msg: "Budget cannot be negative" },
      },
    },
    priority: {
      type: DataTypes.ENUM("Low", "Medium", "High", "Critical"),
      defaultValue: "Medium",
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("Active", "Completed", "On Hold", "Cancelled"),
      defaultValue: "Active",
      allowNull: false,
    },
    progress: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: "Progress cannot be less than 0%" },
        max: { args: [100], msg: "Progress cannot exceed 100%" },
      },
    },
    start_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: "Start date must be a valid date" },
      },
    },
    deadline: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: "Deadline must be a valid date" },
        isAfterStartDate(value) {
          if (value && this.start_date && new Date(value) < new Date(this.start_date)) {
            throw new Error("Deadline must be after the start date");
          }
        },
      },
    },
    risk_score: {
      type: DataTypes.FLOAT,
      defaultValue: 0.0,
      validate: {
        min: { args: [0], msg: "Risk score cannot be negative" },
        max: { args: [100], msg: "Risk score cannot exceed 100" },
      },
    },
    risk_level: {
      type: DataTypes.ENUM("Normal", "Low", "Medium", "High", "Critical"),
      defaultValue: "Normal",
      allowNull: false,
    },
    is_archived: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Define Associations
Project.belongsTo(User, { foreignKey: "manager_id", as: "manager" });
Project.belongsTo(User, { foreignKey: "created_by", as: "creator" });
User.hasMany(Project, { foreignKey: "manager_id", as: "managedProjects" });
User.hasMany(Project, { foreignKey: "created_by", as: "createdProjects" });

export { Project };
