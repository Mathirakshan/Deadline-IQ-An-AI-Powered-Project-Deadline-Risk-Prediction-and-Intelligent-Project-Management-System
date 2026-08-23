import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

/**
 * @description Sequelize model for email_verification_tokens table.
 * Stores hashed OTP codes for verifying new user email addresses.
 * OTPs are NEVER stored in plain text — only bcrypt hashes.
 */
const EmailVerificationToken = sequelize.define(
  "EmailVerificationToken",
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
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    code_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "bcrypt hash of the 6-digit OTP — never stored as plain text",
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: "Number of failed verification attempts for this token",
    },
    used_at: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      comment: "Timestamp when token was successfully consumed — null if not yet used",
    },
  },
  {
    tableName: "email_verification_tokens",
    timestamps: true,
    indexes: [
      {
        fields: ["user_id"],
      },
    ],
  }
);

export { EmailVerificationToken };
