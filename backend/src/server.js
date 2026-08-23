import dotenv from "dotenv";

// Load environment variables before any other imports
dotenv.config({
  path: "./.env",
});

import { app } from "./app.js";
import { sequelize, ensureDatabaseExists } from "./config/database.js";
import { seedDatabase } from "./config/seeder.js";
import { User } from "./models/userModel.js";
import { Project } from "./models/projectModel.js";
import { ProjectMember } from "./models/projectMemberModel.js";
import { Task } from "./models/taskModel.js";
import { Comment } from "./models/commentModel.js";
import { Attachment } from "./models/attachmentModel.js";
import { AIPrediction } from "./models/aiPredictionModel.js";
import { Notification } from "./models/notificationModel.js";
import { Report } from "./models/reportModel.js";
import { ProgressLog } from "./models/progressLogModel.js";
import { UserSettings } from "./models/userSettingsModel.js";
import { EmailVerificationToken } from "./models/emailVerificationTokenModel.js";
import { PasswordResetToken } from "./models/passwordResetTokenModel.js";


const PORT = process.env.PORT || 5000;

// Handle system-level Uncaught Exceptions
process.on("uncaughtException", (error) => {
  console.error("FATAL ERROR: Uncaught Exception! Shutting down...");
  console.error(error.name, error.message);
  console.error(error.stack);
  process.exit(1);
});

// Bootstrap Database & Server connection
const startServer = async () => {
  try {
    console.log("[Server] Bootstrapping services...");

    // 1. Ensure database exists
    await ensureDatabaseExists();

    // 2. Authenticate database connection
    await sequelize.authenticate();
    console.log("[Database] Sequelize connection authenticated successfully.");

    // Sync database models (creates/updates tables in MySQL according to schema definitions)
    await sequelize.sync({ alter: true });
    console.log("[Database] Database synchronization complete. Models are ready.");

    // ── Backward Compatibility Migration ──────────────────────────────────────
    // All users that existed before email verification was added are automatically
    // marked as verified so they don't need to re-verify their existing accounts.
    const [updatedCount] = await User.update(
      { email_verified: true },
      { where: { email_verified: false } }
    );
    if (updatedCount > 0) {
      console.log(`[Migration] Marked ${updatedCount} existing user(s) as email_verified = true.`);
    }
    // ─────────────────────────────────────────────────────────────────────────


    // Run database seeder
    await seedDatabase();

    // 3. Start Listening for HTTP requests
    const server = app.listen(PORT, () => {
      console.log(`=========================================`);
      console.log(`  DeadlineIQ Server Running Successfully`);
      console.log(`  Environment : ${process.env.NODE_ENV}`);
      console.log(`  Listening on: http://localhost:${PORT}`);
      console.log(`=========================================`);
    });

    // Handle system-level Unhandled Promise Rejections
    process.on("unhandledRejection", (error) => {
      console.error("FATAL ERROR: Unhandled Promise Rejection! Shutting down gracefully...");
      console.error(error.name, error.message);
      console.error(error.stack);

      if (server) {
        server.close(() => {
          process.exit(1);
        });
      } else {
        process.exit(1);
      }
    });

  } catch (error) {
    console.error("FATAL ERROR: Server bootstrapping failed!");
    console.error(error.message);
    process.exit(1);
  }
};

startServer();
