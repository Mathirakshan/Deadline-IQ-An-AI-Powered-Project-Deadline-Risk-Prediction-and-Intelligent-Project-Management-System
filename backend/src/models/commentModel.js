import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Task } from "./taskModel.js";

const Comment = sequelize.define(
  "Comment",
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
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Comment text cannot be empty" },
        len: { args: [1, 2000], msg: "Comment must be under 2000 characters" },
      },
    },
  },
  {
    timestamps: true, // Will automatically handle createdAt and updatedAt columns
  }
);

// Define Associations
Comment.belongsTo(Task, { foreignKey: "task_id", as: "task" });
Comment.belongsTo(User, { foreignKey: "user_id", as: "author" });

Task.hasMany(Comment, { foreignKey: "task_id", as: "comments", onDelete: "CASCADE" });
User.hasMany(Comment, { foreignKey: "user_id", as: "comments", onDelete: "CASCADE" });

export { Comment };
