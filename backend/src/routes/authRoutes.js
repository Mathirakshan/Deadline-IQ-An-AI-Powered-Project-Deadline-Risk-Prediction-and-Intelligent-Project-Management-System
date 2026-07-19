import { Router } from "express";
import {
  registerUser,
  loginUser,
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

// Public Routes
router.post("/register", validateRegister, registerUser);
router.post("/login", validateLogin, loginUser);

// Protected Routes (Require JWT authentication)
router.get("/profile", authMiddleware, getUserProfile);
router.post("/change-password", authMiddleware, validateChangePassword, changePassword);
router.get("/users", authMiddleware, getAllUsers);
router.put("/users/:id", authMiddleware, updateUser);
router.delete("/users/:id", authMiddleware, deleteUser);

export default router;
