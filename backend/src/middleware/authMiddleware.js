import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

/**
 * @description Authentication guard middleware.
 * Intercepts requests, validates JWT tokens, verifies user existence,
 * and attaches the authenticated user instance to the request object.
 */
const authMiddleware = async (req, res, next) => {
  try {
    let token = null;

    // 1. Check for Authorization header and format (Bearer <token>)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      throw new ApiError(401, "Authentication required. Access denied.");
    }

    // 2. Verify token signature
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      if (jwtError.name === "TokenExpiredError") {
        throw new ApiError(401, "Session expired. Please log in again.");
      }
      throw new ApiError(401, "Invalid authentication token.");
    }

    // 3. Check if user still exists in the database
    const user = await User.findByPk(decoded.id);
    if (!user) {
      throw new ApiError(401, "The account associated with this token no longer exists.");
    }

    // 4. Attach user instance to request object for access in subsequent routes
    req.user = user;
    next();
  } catch (error) {
    next(error); // Passes the error to our global errorHandler middleware
  }
};

export { authMiddleware };
