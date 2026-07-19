import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";

const UserSettings = sequelize.define(
  "UserSettings",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: "Users",
        key: "id",
      },
    },
    preferences: {
      type: DataTypes.JSON, // Stores theme, font size, compact mode, sidebar collapse
      allowNull: false,
      defaultValue: {
        theme: "dark",
        fontSize: "medium",
        compactMode: false,
        sidebarCollapse: false,
        animations: true,
        language: "en",
        timeZone: "UTC",
        dateFormat: "YYYY-MM-DD",
        currency: "USD",
      },
    },
    alerts: {
      type: DataTypes.JSON, // Stores configuration preferences for notifications alerts
      allowNull: false,
      defaultValue: {
        emailAlerts: true,
        pushNotifications: true,
        deadlineAlerts: true,
        bugAlerts: true,
        weeklyReports: true,
        monthlyReports: true,
        soundNotifications: true,
        desktopNotifications: true,
      },
    },
  },
  {
    timestamps: true,
    tableName: "UserSettings",
  }
);

// Define Associations
UserSettings.belongsTo(User, { foreignKey: "user_id", as: "user" });
User.hasOne(UserSettings, { foreignKey: "user_id", as: "settings", onDelete: "CASCADE" });

export { UserSettings };
