import { ApiError } from "../utils/apiError.js";

/**
 * @description Role-based authorization middleware factory.
 * Restricts access to routes based on user role.
 * Must be registered AFTER the authMiddleware.
 * 
 * @param {...string} allowedRoles - List of roles permitted to access the route (e.g. 'admin', 'manager').
 * @returns {Function} Express middleware function.
 */
const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    // 1. Ensure user object is present (sanity check)
    if (!req.user) {
      return next(new ApiError(500, "Authorization context is missing. Check middleware sequence."));
    }

    // 2. Match role against allowed list
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access Denied. Required role: [${allowedRoles.join(" or ")}], your role: [${req.user.role}]`
        )
      );
    }

    next();
  };
};

export { roleMiddleware };
