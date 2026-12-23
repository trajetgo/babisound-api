const ApiError = require("../utils/ApiError");

const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            throw new ApiError(
                401, 
                "UNAUTHORIZED", 
                "Authentification requise"
            );
        }

        if (!allowedRoles.includes(req.user.role)) {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Accès réservé aux propriétaires de studios"
            );
        }

        next();
    };
};

module.exports = requireRole;