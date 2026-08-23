import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  registerUser,
  loginUser,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  getUserProfile,
  changePassword,
  getAllUsers,
  updateUser,
  deleteUser,
} from "../controllers/authController.js";
import {
  validateRegister,
  validateLogin,
  validateChangePassword,
} from "../middleware/authValidator.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// Rate Limiters for sensitive OTP endpoints
// More restrictive than the global limiter in app.js
// ─────────────────────────────────────────────────────────────────────────────

/** Strict limiter for OTP submission and verification — 10 attempts per 15 min per IP */
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many attempts. Please wait 15 minutes before trying again.",
  },
});

/** Limiter for sending/resending OTP emails — 5 requests per 15 min per IP */
const sendOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many code requests. Please wait 15 minutes before trying again.",
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Public Routes — No Authentication Required
// ─────────────────────────────────────────────────────────────────────────────

// Auth core
router.post("/register", validateRegister, registerUser);
router.post("/login", validateLogin, loginUser);

// Email verification
router.post("/verify-email", otpLimiter, verifyEmail);
router.post("/resend-verification", sendOtpLimiter, resendVerificationEmail);

// Forgot password flow
router.post("/forgot-password", sendOtpLimiter, forgotPassword);
router.post("/verify-reset-code", otpLimiter, verifyResetCode);
router.post("/reset-password", otpLimiter, resetPassword);

// ─────────────────────────────────────────────────────────────────────────────
// Protected Routes — JWT Authentication Required
// ─────────────────────────────────────────────────────────────────────────────

router.get("/profile", authMiddleware, getUserProfile);
router.post("/change-password", authMiddleware, validateChangePassword, changePassword);
router.get("/users", authMiddleware, getAllUsers);
router.put("/users/:id", authMiddleware, updateUser);
router.delete("/users/:id", authMiddleware, deleteUser);

export default router;
