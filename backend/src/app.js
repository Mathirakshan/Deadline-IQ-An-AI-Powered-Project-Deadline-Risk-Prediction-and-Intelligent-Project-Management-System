import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middleware/errorHandler.js";
import { ApiError } from "./utils/apiError.js";
import { ApiResponse } from "./utils/apiResponse.js";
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

// 1. CORS Configuration
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);

// 2. Helmet Security Headers
app.use(helmet());

// 3. Request Logging with Morgan
// Log requests only when not running tests
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// 4. Request Parsing Middlewares
app.use(express.json({ limit: "16kb" })); // Parse JSON payloads
app.use(express.urlencoded({ extended: true, limit: "16kb" })); // Parse URL-encoded payloads

// 5. Rate Limiting Middleware
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 mins default
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // limit each IP to 100 requests per window
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    statusCode: 429,
    message: "Too many requests from this IP, please try again after 15 minutes.",
  },
});
if (process.env.NODE_ENV === "production") {
  app.use("/api/", limiter);
}

// 6. Base Health Check Route
app.get("/api/v1/healthcheck", (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, { status: "OK", uptime: process.uptime() }, "Server is running smoothly"));
});

// Auth Routes registration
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
