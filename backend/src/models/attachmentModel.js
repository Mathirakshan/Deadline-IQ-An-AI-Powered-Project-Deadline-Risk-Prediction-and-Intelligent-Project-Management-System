import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Task } from "./taskModel.js";

const Attachment = sequelize.define(
  "Attachment",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    task_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Tasks",
        key: "id",
      },
    },
    file_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "File name cannot be empty" },
      },
    },
    file_path: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: "File path cannot be empty" },
      },
    },
    file_size: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: "File size cannot be negative" },
      },
    },
    uploaded_by: {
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
    createdAt: "uploaded_at", // Custom column name to match user request
    updatedAt: false, // Attachments are read-only / immutable once uploaded
  }
);

// Define Associations
Attachment.belongsTo(Task, { foreignKey: "task_id", as: "task" });
Attachment.belongsTo(User, { foreignKey: "uploaded_by", as: "uploader" });

Task.hasMany(Attachment, { foreignKey: "task_id", as: "attachments", onDelete: "CASCADE" });
User.hasMany(Attachment, { foreignKey: "uploaded_by", as: "uploads", onDelete: "CASCADE" });

export { Attachment };
