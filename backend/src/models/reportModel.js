import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";

const Report = sequelize.define(
  "Report",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    project_id: {
      type: DataTypes.UUID,
      allowNull: true, // Nullable for global cross-project reports
      references: {
        model: "Projects",
        key: "id",
      },
    },
    generated_by: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    report_type: {
      type: DataTypes.ENUM(
        "Risk Analysis",
        "Sprint Summary",
        "Resource Utilization",
        "Executive Overview"
      ),
      defaultValue: "Risk Analysis",
      allowNull: false,
    },
    report_data: {
      type: DataTypes.JSON, // Stores serialized report statistics and structures
      allowNull: false,
    },
  },
  {
    timestamps: true,
    createdAt: "generated_at", // Custom column name to match user request
    updatedAt: false, // Reports are historical documents and not updated
  }
);

// Define Associations
Report.belongsTo(Project, { foreignKey: "project_id", as: "project" });
Report.belongsTo(User, { foreignKey: "generated_by", as: "generator" });

Project.hasMany(Report, { foreignKey: "project_id", as: "reports", onDelete: "CASCADE" });
User.hasMany(Report, { foreignKey: "generated_by", as: "reports", onDelete: "SET NULL" });

export { Report };
