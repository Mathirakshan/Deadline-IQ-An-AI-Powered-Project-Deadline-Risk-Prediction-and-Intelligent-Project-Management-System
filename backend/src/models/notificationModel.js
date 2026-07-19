import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";

const Notification = sequelize.define(
  "Notification",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Notification message title cannot be empty" },
      },
    },
    type: {
      type: DataTypes.ENUM("Risk Alert", "Task Alert", "Bug Alert", "System Alert"),
      defaultValue: "System Alert",
      allowNull: false,
    },
    project_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "Projects",
        key: "id",
      },
    },
    read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
  },
  {
    timestamps: true, // Stores createdAt (equivalent to 'time') and updatedAt
  }
);

// Define Associations
Notification.belongsTo(User, { foreignKey: "user_id", as: "recipient" });
Notification.belongsTo(Project, { foreignKey: "project_id", as: "project" });

User.hasMany(Notification, { foreignKey: "user_id", as: "notifications", onDelete: "CASCADE" });
Project.hasMany(Notification, { foreignKey: "project_id", as: "notifications", onDelete: "CASCADE" });

export { Notification };
