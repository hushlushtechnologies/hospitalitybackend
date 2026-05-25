import ApiError from '../utils/ApiError.js';

/**
 * Middleware to restrict access to endpoints based on specific User Roles.
 * Must be attached AFTER isAuthenticated middleware.
 * 
 * @param {...string} roles - Permitted roles (e.g. 'admin', 'vendor', 'customer')
 */
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(500, 'Authorization middleware called before authentication.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access Denied: Your role '${req.user.role}' is not authorized to access this resource.`
        )
      );
    }

    next();
  };
};
