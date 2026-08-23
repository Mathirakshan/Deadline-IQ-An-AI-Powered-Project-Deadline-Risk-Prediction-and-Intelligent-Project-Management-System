import { sequelize } from "../config/database.js";
import { User } from "./userModel.js";
import { Project } from "./projectModel.js";
import { ProjectMember } from "./projectMemberModel.js";
import { Task } from "./taskModel.js";
import { Comment } from "./commentModel.js";
import { Attachment } from "./attachmentModel.js";
import { AIPrediction } from "./aiPredictionModel.js";
import { Notification } from "./notificationModel.js";
import { Report } from "./reportModel.js";
import { ProgressLog } from "./progressLogModel.js";
import { UserSettings } from "./userSettingsModel.js";
import { EmailVerificationToken } from "./emailVerificationTokenModel.js";
import { PasswordResetToken } from "./passwordResetTokenModel.js";

// Centralizing database and model exports for easy importing and clean association loading
export {
  sequelize,
  User,
  Project,
  ProjectMember,
  Task,
  Comment,
  Attachment,
  AIPrediction,
  Notification,
  Report,
  ProgressLog,
  UserSettings,
  EmailVerificationToken,
  PasswordResetToken,
};

