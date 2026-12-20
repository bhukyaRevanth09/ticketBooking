import AppError from "../errors/AppError.js";

export const requirePermission = (...requiredPermissions) => {

    return (req, res, next) => {

        if (!req.user) {
            throw new AppError(
                "Authentication required",
                401,
                "AUTHENTICATION_REQUIRED"
            );
        }

        const hasPermission = requiredPermissions.every(
            permission =>
                req.user.permissions.includes(permission)
        );

        if (!hasPermission) {
            throw new AppError(
                "You do not have permission to perform this action",
                403,
                "FORBIDDEN"
            );
        }

        next();
    };
};