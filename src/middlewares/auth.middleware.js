const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const sessionRepository = require("../repositories/session.repository");
// const jwt = require("jsonwebtoken"); // Décommentez si vous utilisez JWT

const authenticate = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const bearerToken =
        authHeader && authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : null;

    const cookieToken = req.cookies?.auth_token || null;
    const token = bearerToken || cookieToken;

    if (!token) {
        throw new ApiError(
            401,
            "UNAUTHORIZED",
            "Session manquante ou non authentifiée"
        );
    }

    const session = await sessionRepository.findValidByRawToken(token);

    if (!session || !session.user) {
        throw new ApiError(
            401,
            "INVALID_TOKEN",
            "Session invalide ou expirée"
        );
    }

    const { password: _, ...safeUser } = session.user;
    req.user = safeUser;
    req.token = token;
    next();
});

module.exports = authenticate;
