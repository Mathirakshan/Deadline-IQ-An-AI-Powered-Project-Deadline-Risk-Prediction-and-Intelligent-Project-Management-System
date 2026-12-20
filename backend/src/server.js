import dotenv from "dotenv";

// Load environment variables before any other imports
dotenv.config({
  path: "./.env",
});

import { app } from "./app.js";
import { sequelize, ensureDatabaseExists, DB_HOST, DB_PORT, DB_NAME, useSsl } from "./config/database.js";
import { seedDatabase } from "./config/seeder.js";
import { User } from "./models/userModel.js";
import "./models/index.js";

const PORT = Number(process.env.PORT) || 5000;
const HOST = "0.0.0.0";
// TiDB Cloud works best with `safe` sync (creates missing tables without risky repeated ALTER TABLEs).
// Set DB_SYNC_MODE=alter only during local schema iteration, or DB_SYNC_MODE=none to skip sync.
const DB_SYNC_MODE = (process.env.DB_SYNC_MODE || "safe").toLowerCase();

process.on("uncaughtException", (error) => {
  console.error("FATAL ERROR: Uncaught Exception! Shutting down...");
  console.error(error.name, error.message);
  console.error(error.stack);
  process.exit(1);
});

const startServer = async () => {
  try {
    console.log("[Server] Bootstrapping DeadlineIQ API...");
    console.log(`[Database] Target: ${DB_HOST}:${DB_PORT}/${DB_NAME} (SSL: ${useSsl ? "ON" : "OFF"})`);

    // 1. Ensure database exists (gracefully skipped on restricted managed DBs like TiDB Cloud)
    await ensureDatabaseExists();

    // 2. Authenticate database connection
    await sequelize.authenticate();
    console.log("[Database] Sequelize connection authenticated successfully.");

    // 3. Synchronize database models safely for MySQL / TiDB
    if (DB_SYNC_MODE === "alter") {
      await sequelize.sync({ alter: true });
      console.log("[Database] Sync complete (mode: alter).");
    } else if (DB_SYNC_MODE === "none") {
      console.log("[Database] Sync skipped (mode: none).");
    } else {
      await sequelize.sync();
      console.log("[Database] Sync complete (mode: safe).");
    }

    // 4. Seed initial demo users if missing
    if ((process.env.RUN_SEEDER || "true").toLowerCase() !== "false") {
      await seedDatabase();
    }

    // 5. Backward compatibility: mark pre-existing demo/legacy users as verified if configured
    if ((process.env.AUTO_VERIFY_LEGACY_USERS || "false").toLowerCase() === "true") {
      const [updatedCount] = await User.update(
        { email_verified: true },
        { where: { email_verified: false } }
      );
      if (updatedCount > 0) {
        console.log(`[Migration] Marked ${updatedCount} existing user(s) as email_verified = true.`);
      }
    }

    // 6. Start listening for HTTP requests on 0.0.0.0 (required for Render)
    const server = app.listen(PORT, HOST, () => {
      console.log("==================================================");
      console.log("  DeadlineIQ API Server Running Successfully");
      console.log(`  Environment : ${process.env.NODE_ENV || "development"}`);
      console.log(`  Listening on: http://${HOST}:${PORT}`);
      console.log(`  Health check: /api/v1/healthcheck`);
      console.log("==================================================");
    });

    const shutdown = (signal) => {
      console.log(`[Server] Received ${signal}. Closing HTTP server & DB pool...`);
      server.close(async () => {
        await sequelize.close().catch(() => {});
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("unhandledRejection", (error) => {
      console.error("FATAL ERROR: Unhandled Promise Rejection! Shutting down gracefully...");
      console.error(error?.name, error?.message);
      server.close(() => process.exit(1));
    });
  } catch (error) {
    console.error("FATAL ERROR: Server bootstrapping failed!");
    console.error(error.message);
    process.exit(1);
  }
};

startServer();
