import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { Project } from "./projectModel.js";

const AIPrediction = sequelize.define(
  "AIPrediction",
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
    risk_score: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0.0,
      validate: {
        min: { args: [0.0], msg: "Risk score cannot be negative" },
        max: { args: [100.0], msg: "Risk score cannot exceed 100%" },
      },
    },
    risk_level: {
      type: DataTypes.ENUM("Normal", "Low", "Medium", "High", "Critical"),
      defaultValue: "Normal",
      allowNull: false,
    },
    predicted_delay_days: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: "Delay days cannot be negative" },
      },
    },
    risk_factors: {
      type: DataTypes.JSON, // Stores array of identified risk factors
      allowNull: true,
    },
    recommendations: {
      type: DataTypes.JSON, // Stores array of recommended mitigations
      allowNull: true,
    },
    prediction_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
    },
  },
  {
    timestamps: false, // Using prediction_date instead of createdAt/updatedAt
    tableName: "AIPredictions",
  }
);

// Define Associations
AIPrediction.belongsTo(Project, { foreignKey: "project_id", as: "project" });
Project.hasMany(AIPrediction, { foreignKey: "project_id", as: "predictions", onDelete: "CASCADE" });

export { AIPrediction };
