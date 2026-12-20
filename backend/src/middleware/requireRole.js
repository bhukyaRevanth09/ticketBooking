import AppError from "../errors/AppError.js";

export const requireRole = (...allowedRoles) => {

    return (req, res, next) => {

        if (!req.user) {
            throw new AppError(
                "Authentication required",
                401,
                "AUTHENTICATION_REQUIRED"
            );
        }

        if (!allowedRoles.includes(req.user.role)) {
            throw new AppError(
                "You do not have permission to access this resource",
                403,
                "FORBIDDEN"
            );
        }
 
        next();
    };
};