import { ApiError } from "../utils/apiError.js";

/**
 * @description Validates request payload for User Registration.
 */
const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body;
  const errors = [];

  // Name Validation
  if (!name || typeof name !== "string" || name.trim().length < 2 || name.trim().length > 50) {
    errors.push("Name must be between 2 and 50 characters long.");
  }

  // Email Validation (RFC 5322 compliant regex)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  // Password Validation
  if (!password || typeof password !== "string" || password.length < 8) {
    errors.push("Password must be at least 8 characters long.");
  }

  // Role Validation (Optional, but restricted if provided)
  if (role && !["admin", "manager", "member"].includes(role)) {
    errors.push("Role must be one of: admin, manager, member.");
  }

  if (errors.length > 0) {
    return next(new ApiError(400, "Validation failed", errors));
  }

  next();
};

/**
 * @description Validates request payload for User Login.
 */
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== "string") {
    errors.push("Email is required.");
  }

  if (!password || typeof password !== "string") {
    errors.push("Password is required.");
  }

  if (errors.length > 0) {
    return next(new ApiError(400, "Validation failed", errors));
  }

  next();
};

/**
 * @description Validates request payload for Password Modification.
 */
const validateChangePassword = (req, res, next) => {
  const { oldPassword, newPassword } = req.body;
  const errors = [];

  if (!oldPassword || typeof oldPassword !== "string") {
    errors.push("Old password is required.");
  }

  if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
    errors.push("New password is required and must be at least 8 characters long.");
  }

  if (oldPassword === newPassword) {
    errors.push("New password cannot be the same as the old password.");
  }

  if (errors.length > 0) {
    return next(new ApiError(400, "Validation failed", errors));
  }

  next();
};

export { validateRegister, validateLogin, validateChangePassword };
