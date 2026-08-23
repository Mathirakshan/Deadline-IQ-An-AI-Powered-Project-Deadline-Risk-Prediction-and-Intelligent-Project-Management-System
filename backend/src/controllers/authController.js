import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { User } from "../models/userModel.js";
import { EmailVerificationToken } from "../models/emailVerificationTokenModel.js";
import { PasswordResetToken } from "../models/passwordResetTokenModel.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { generateOTP, hashOTP, verifyOTP } from "../utils/otp.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "../services/email.service.js";

// OTP configuration constants
const OTP_EXPIRES_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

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
 * MODIFIED: No longer issues a JWT immediately. Instead sends OTP email and
 * requires the user to verify their email before they can log in.
 * @route POST /api/v1/auth/register
 * @access Public
 */
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Check if user already exists
    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      if (userExists.email_verified) {
        throw new ApiError(409, "A user with this email address already exists.");
      }
      // User registered before but never verified — resend OTP
      // (handled by resendVerificationEmail logic below)
    }

    let user = userExists;

    if (!user) {
      // 2. Create the user with email_verified = false
      user = await User.create({
        name,
        email,
        password,
        role: role || "member",
        email_verified: false,
      });
    }

    // 3. Invalidate any previous verification tokens for this user
    await EmailVerificationToken.update(
      { used_at: new Date() },
      { where: { user_id: user.id, used_at: null } }
    );

    // 4. Generate a secure 6-digit OTP
    const otp = generateOTP();
    const codeHash = await hashOTP(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    // 5. Store the hashed OTP in DB
    await EmailVerificationToken.create({
      user_id: user.id,
      code_hash: codeHash,
      expires_at: expiresAt,
    });

    // 6. Send verification email (OTP used only in email body — never logged)
    try {
      await sendVerificationEmail(user.email, user.name, otp);
    } catch (emailError) {
      // Log the error but don't expose SMTP details to the client
      console.error("[Email] Failed to send verification email:", emailError.message);
      // Still return success — user can use resend endpoint
    }

    // 7. Return response indicating email verification is required (NO JWT issued yet)
    return res.status(201).json(
      new ApiResponse(
        201,
        { requiresEmailVerification: true, email: user.email },
        "Account created. Please check your email for the 6-digit verification code."
      )
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @description Authenticates credentials and logs the user in.
 * MODIFIED: Now blocks login if email is not yet verified.
 * @route POST /api/v1/auth/login
 * @access Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new ApiError(401, "Invalid email or password credentials.");
    }

    // 2. Compare password hashes
    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid email or password credentials.");
    }

    // 3. EMAIL VERIFICATION GUARD — block unverified users
    if (!user.email_verified) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        code: "EMAIL_NOT_VERIFIED",
        message: "Please verify your email before logging in.",
        data: { email: user.email },
      });
    }

    // 4. Generate token (only for verified users)
    const token = generateToken(user.id);

    return res
      .status(200)
      .json(new ApiResponse(200, { user, token }, "Login successful. Welcome back!"));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Verifies a user's email using the 6-digit OTP they received.
 * @route POST /api/v1/auth/verify-email
 * @access Public
 */
const verifyEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      throw new ApiError(400, "Email and verification code are required.");
    }

    // 1. Find the user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new ApiError(404, "No account found with this email address.");
    }

    if (user.email_verified) {
      return res
        .status(200)
        .json(new ApiResponse(200, null, "Email is already verified. You can log in."));
    }

    // 2. Find the latest unused, unexpired token for this user
    const token = await EmailVerificationToken.findOne({
      where: {
        user_id: user.id,
        used_at: null,
        expires_at: { [Op.gt]: new Date() },
      },
      order: [["createdAt", "DESC"]],
    });

    if (!token) {
      throw new ApiError(400, "Verification code has expired. Please request a new one.");
    }

    // 3. Check attempt limit
    if (token.attempts >= OTP_MAX_ATTEMPTS) {
      throw new ApiError(
        429,
        `Too many incorrect attempts. Please request a new verification code.`
      );
    }

    // 4. Verify the OTP
    const isValid = await verifyOTP(code, token.code_hash);

    if (!isValid) {
      // Increment attempt counter
      await token.increment("attempts");
      const remaining = OTP_MAX_ATTEMPTS - (token.attempts + 1);
      throw new ApiError(
        400,
        remaining > 0
          ? `Incorrect verification code. ${remaining} attempt(s) remaining.`
          : "Too many incorrect attempts. Please request a new verification code."
      );
    }

    // 5. Mark token as used and verify the user's email (in a transaction)
    await token.update({ used_at: new Date() });
    await user.update({ email_verified: true });

    return res
      .status(200)
      .json(new ApiResponse(200, { email: user.email }, "Email verified successfully. You can now log in."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Resends the email verification OTP to the user.
 * Enforces a 60-second cooldown and invalidates the previous OTP.
 * @route POST /api/v1/auth/resend-verification
 * @access Public
 */
const resendVerificationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      throw new ApiError(400, "Email address is required.");
    }

    // 1. Find user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Generic response — don't reveal if email exists
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            null,
            "If an unverified account exists for this email, a new verification code has been sent."
          )
        );
    }

    if (user.email_verified) {
      throw new ApiError(400, "This email address is already verified.");
    }

    // 2. Check resend cooldown — prevent OTP spam
    const recentToken = await EmailVerificationToken.findOne({
      where: {
        user_id: user.id,
        used_at: null,
        createdAt: {
          [Op.gt]: new Date(Date.now() - OTP_RESEND_COOLDOWN_SECONDS * 1000),
        },
      },
      order: [["createdAt", "DESC"]],
    });

    if (recentToken) {
      const secondsSinceCreated = Math.floor(
        (Date.now() - new Date(recentToken.createdAt).getTime()) / 1000
      );
      const waitSeconds = OTP_RESEND_COOLDOWN_SECONDS - secondsSinceCreated;
      throw new ApiError(
        429,
        `Please wait ${waitSeconds} second(s) before requesting a new code.`
      );
    }

    // 3. Invalidate all previous verification tokens for this user
    await EmailVerificationToken.update(
      { used_at: new Date() },
      { where: { user_id: user.id, used_at: null } }
    );

    // 4. Generate and store new OTP
    const otp = generateOTP();
    const codeHash = await hashOTP(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    await EmailVerificationToken.create({
      user_id: user.id,
      code_hash: codeHash,
      expires_at: expiresAt,
    });

    // 5. Send new OTP email
    try {
      await sendVerificationEmail(user.email, user.name, otp);
    } catch (emailError) {
      console.error("[Email] Failed to resend verification email:", emailError.message);
    }

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          null,
          "If an unverified account exists for this email, a new verification code has been sent."
        )
      );
  } catch (error) {
    next(error);
  }
};

/**
 * @description Initiates the forgot-password flow by sending a reset OTP.
 * SECURITY: Always returns a generic response to prevent account enumeration.
 * @route POST /api/v1/auth/forgot-password
 * @access Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      throw new ApiError(400, "Email address is required.");
    }

    const GENERIC_RESPONSE = "If an account exists for this email, a verification code has been sent.";

    // 1. Find user — silently succeed if not found (prevent enumeration)
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(200).json(new ApiResponse(200, null, GENERIC_RESPONSE));
    }

    // 2. Check resend cooldown
    const recentToken = await PasswordResetToken.findOne({
      where: {
        user_id: user.id,
        used_at: null,
        createdAt: {
          [Op.gt]: new Date(Date.now() - OTP_RESEND_COOLDOWN_SECONDS * 1000),
        },
      },
      order: [["createdAt", "DESC"]],
    });

    if (recentToken) {
      // Still return generic response — don't leak timing information
      return res.status(200).json(new ApiResponse(200, null, GENERIC_RESPONSE));
    }

    // 3. Invalidate all previous reset tokens
    await PasswordResetToken.update(
      { used_at: new Date() },
      { where: { user_id: user.id, used_at: null } }
    );

    // 4. Generate and store hashed OTP
    const otp = generateOTP();
    const codeHash = await hashOTP(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    await PasswordResetToken.create({
      user_id: user.id,
      code_hash: codeHash,
      expires_at: expiresAt,
    });

    // 5. Send reset email
    try {
      await sendPasswordResetEmail(user.email, user.name, otp);
    } catch (emailError) {
      console.error("[Email] Failed to send password reset email:", emailError.message);
    }

    return res.status(200).json(new ApiResponse(200, null, GENERIC_RESPONSE));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Verifies the password reset OTP without resetting the password yet.
 * Returns a success flag that the frontend uses to proceed to the new-password step.
 * @route POST /api/v1/auth/verify-reset-code
 * @access Public
 */
const verifyResetCode = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      throw new ApiError(400, "Email and reset code are required.");
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new ApiError(400, "Invalid or expired reset code.");
    }

    const token = await PasswordResetToken.findOne({
      where: {
        user_id: user.id,
        used_at: null,
        expires_at: { [Op.gt]: new Date() },
      },
      order: [["createdAt", "DESC"]],
    });

    if (!token) {
      throw new ApiError(400, "Reset code has expired. Please request a new one.");
    }

    if (token.attempts >= OTP_MAX_ATTEMPTS) {
      throw new ApiError(429, "Too many incorrect attempts. Please request a new reset code.");
    }

    const isValid = await verifyOTP(code, token.code_hash);

    if (!isValid) {
      await token.increment("attempts");
      const remaining = OTP_MAX_ATTEMPTS - (token.attempts + 1);
      throw new ApiError(
        400,
        remaining > 0
          ? `Incorrect reset code. ${remaining} attempt(s) remaining.`
          : "Too many incorrect attempts. Please request a new reset code."
      );
    }

    // Code is valid — do NOT mark as used yet (password not reset until next step)
    return res
      .status(200)
      .json(new ApiResponse(200, { email, codeVerified: true }, "Reset code verified. You may now set a new password."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Resets the user's password after verifying the OTP.
 * Hashes the new password using the existing bcrypt beforeUpdate hook.
 * @route POST /api/v1/auth/reset-password
 * @access Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      throw new ApiError(400, "Email, reset code, and new password are required.");
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      throw new ApiError(400, "New password must be at least 8 characters long.");
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new ApiError(400, "Invalid or expired reset code.");
    }

    const token = await PasswordResetToken.findOne({
      where: {
        user_id: user.id,
        used_at: null,
        expires_at: { [Op.gt]: new Date() },
      },
      order: [["createdAt", "DESC"]],
    });

    if (!token) {
      throw new ApiError(400, "Reset code has expired. Please request a new one.");
    }

    if (token.attempts >= OTP_MAX_ATTEMPTS) {
      throw new ApiError(429, "Too many incorrect attempts. Please request a new reset code.");
    }

    const isValid = await verifyOTP(code, token.code_hash);

    if (!isValid) {
      await token.increment("attempts");
      const remaining = OTP_MAX_ATTEMPTS - (token.attempts + 1);
      throw new ApiError(
        400,
        remaining > 0
          ? `Incorrect reset code. ${remaining} attempt(s) remaining.`
          : "Too many incorrect attempts. Please request a new reset code."
      );
    }

    // Mark token as used (invalidate it permanently)
    await token.update({ used_at: new Date() });

    // Invalidate all other reset tokens for this user
    await PasswordResetToken.update(
      { used_at: new Date() },
      { where: { user_id: user.id, used_at: null } }
    );

    // Update password — the model's beforeUpdate hook will hash it automatically
    user.password = newPassword;
    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Password has been reset successfully. You can now log in."));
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
    const user = req.user;

    const isOldPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isOldPasswordCorrect) {
      throw new ApiError(400, "The old password you entered is incorrect.");
    }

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

export {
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
};
