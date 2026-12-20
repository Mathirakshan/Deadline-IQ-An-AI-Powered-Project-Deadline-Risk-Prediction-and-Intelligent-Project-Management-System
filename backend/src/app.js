import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middleware/errorHandler.js";
import { ApiError } from "./utils/apiError.js";
import { ApiResponse } from "./utils/apiResponse.js";
import { sequelize } from "./config/database.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import taskRouter from "./routes/taskRoutes.js";
import commentRouter from "./routes/commentRoutes.js";
import attachmentRouter from "./routes/attachmentRoutes.js";
import aiPredictionRouter from "./routes/aiPredictionRoutes.js";
import notificationRouter from "./routes/notificationRoutes.js";
import reportRouter from "./routes/reportRoutes.js";
import progressLogRouter from "./routes/progressLogRoutes.js";
import userSettingsRouter from "./routes/userSettingsRoutes.js";

const app = express();

// Required on Render (and other reverse-proxied hosts) for accurate client IPs & rate limiting
app.set("trust proxy", 1);

// 1. CORS Configuration (supports comma-separated origins for Render + local dev)
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests (curl, Render health checks, Postman)
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0 || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `CORS origin ${origin} is not allowed`));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 2. Helmet Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// 3. Request Logging with Morgan
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
}

// 4. Request Parsing Middlewares
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// 5. Rate Limiting Middleware
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many requests from this IP, please try again shortly.",
  },
});
if (process.env.NODE_ENV === "production") {
  app.use("/api/", limiter);
}

// 6. Root & Health Check Routes (Render healthCheckPath target)
app.get("/", (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      { service: "DeadlineIQ API", version: "2.0.0", health: "/api/v1/healthcheck" },
      "DeadlineIQ API is online"
    )
  );
});

app.get("/api/v1/healthcheck", async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          status: "OK",
          database: "connected",
          environment: process.env.NODE_ENV || "development",
          uptime: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
        },
        "Server and database are healthy"
      )
    );
  } catch (error) {
    return res.status(503).json(
      new ApiResponse(
        503,
        {
          status: "DEGRADED",
          database: "disconnected",
          error: process.env.NODE_ENV === "production" ? "Database unreachable" : error.message,
        },
        "Database connectivity check failed"
      )
    );
  }
});

// API Routes registration
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/tasks", taskRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/attachments", attachmentRouter);
app.use("/api/v1/predictions", aiPredictionRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/reports", reportRouter);
app.use("/api/v1/progress-logs", progressLogRouter);
app.use("/api/v1/settings", userSettingsRouter);

// 7. Handle Undefined/404 Routes
app.use("*", (req, res, next) => {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
});

// 8. Centralized Error Handler (Must be registered last)
app.use(errorHandler);

export { app };
