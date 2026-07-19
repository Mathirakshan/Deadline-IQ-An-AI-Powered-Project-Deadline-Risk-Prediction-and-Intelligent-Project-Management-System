import { ApiError } from "../utils/apiError.js";

/**
 * @description Centralized error handling middleware for Express.
 * Catches all errors thrown within routes and controllers and returns a
 * clean, standardized JSON response structure to the client.
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  // If the error is not an instance of ApiError, wrap it
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    error = new ApiError(statusCode, message, [], err.stack);
  }

  const response = {
    success: error.success,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    // Only leak stack trace in development mode for debugging
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  };

  res.status(error.statusCode).json(response);
};

export { errorHandler };
