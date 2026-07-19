import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Helper function to generate a JWT token.
 * @param {string} userId - The unique ID of the user.
 * @returns {string} Signed JSON Web Token.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

/**
 * @description Registers a new user.
 * @route POST /api/v1/auth/register
 * @access Public
 */
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Check if user already exists
    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      throw new ApiError(409, "A user with this email address already exists.");
    }

    // 2. Create the user in the database
    // The password will be hashed automatically by our Sequelize hooks.
    const user = await User.create({
      name,
      email,
      password,
      role: role || "member", // Defaults to 'member' if no role is supplied
    });

    // 3. Generate access token
    const token = generateToken(user.id);

    // 4. Return success response (user object will automatically exclude password due to toJSON override)
    return res
      .status(201)
      .json(new ApiResponse(201, { user, token }, "User registered successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Authenticates credentials and logs the user in.
 * @route POST /api/v1/auth/login
 * @access Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Security practice: Don't specify if email or password was wrong to prevent enumeration
      throw new ApiError(401, "Invalid email or password credentials.");
    }

    // 2. Compare password hashes
    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid email or password credentials.");
    }

    // 3. Generate token
    const token = generateToken(user.id);

    return res
      .status(200)
      .json(new ApiResponse(200, { user, token }, "Login successful. Welcome back!"));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Fetches the authenticated user's profile.
 * @route GET /api/v1/auth/profile
 * @access Private
 */
const getUserProfile = async (req, res, next) => {
  try {
    // req.user has already been set by the authMiddleware
    return res
      .status(200)
      .json(new ApiResponse(200, { user: req.user }, "User profile fetched successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Changes password for the authenticated user.
 * @route POST /api/v1/auth/change-password
 * @access Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = req.user; // Retrieved from database via authMiddleware

    // 1. Check if the provided old password matches the current hashed password
    const isOldPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isOldPasswordCorrect) {
      throw new ApiError(400, "The old password you entered is incorrect.");
    }

     // 2. Set the new password
    // The beforeUpdate model hook will trigger and hash this new password when saved
    user.password = newPassword;
    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Password changed successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Retrieves list of all registered users.
 * @route GET /api/v1/auth/users
 * @access Private
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "email", "role", "avatar", "phone", "department", "skills", "joining_date", "status"],
    });
    return res
      .status(200)
      .json(new ApiResponse(200, users, "Users retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Updates user profile details in the database.
 * @route PUT /api/v1/auth/users/:id
 * @access Private
 */
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, avatar, phone, department, skills, status, password } = req.body;

    // Authorization: only the user themselves or an admin can update this user
    if (req.user.id !== id && req.user.role !== "admin") {
      throw new ApiError(403, "You do not have permission to update this user.");
    }

    const user = await User.findByPk(id);
    if (!user) {
      throw new ApiError(404, "User not found.");
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) {
      const roleMap = {
        'Admin': 'admin',
        'Project Manager': 'manager',
        'Team Member': 'member'
      };
      updateData.role = roleMap[role] || role;
    }
    if (avatar !== undefined) updateData.avatar = avatar;
    if (phone !== undefined) updateData.phone = phone;
    if (department !== undefined) updateData.department = department;
    if (skills !== undefined) updateData.skills = skills;
    if (status !== undefined) updateData.status = status;
    if (password !== undefined && password !== "") updateData.password = password;

    await user.update(updateData);

    return res
      .status(200)
      .json(new ApiResponse(200, user, "User updated successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Deletes a user from the database.
 * @route DELETE /api/v1/auth/users/:id
 * @access Private (Admin Only)
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== "admin") {
      throw new ApiError(403, "Only administrators can delete user accounts.");
    }

    const user = await User.findByPk(id);
    if (!user) {
      throw new ApiError(404, "User not found.");
    }

    await user.destroy();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "User deleted successfully."));
  } catch (error) {
    next(error);
  }
};

export { registerUser, loginUser, getUserProfile, changePassword, getAllUsers, updateUser, deleteUser };
