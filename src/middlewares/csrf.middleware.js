const crypto = require("crypto");
const ApiError = require("../utils/ApiError");

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

const verifyCsrf = (req, res, next) => {
    if (SAFE_METHODS.includes(req.method.toUpperCase())) {
        return next();
    }

    // Les clients Mobile natifs utilisent Authorization: Bearer (non vulnérables au CSRF)
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
        return next();
    }

    const cookieToken = req.cookies?.csrfToken;
    const headerToken = req.headers["x-csrf-token"];

    if (!cookieToken || !headerToken || typeof headerToken !== "string") {
        throw new ApiError(403, "EBADCSRFTOKEN", "Token CSRF manquant ou invalide");
    }

    const a = Buffer.from(cookieToken);
    const b = Buffer.from(headerToken);

    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        throw new ApiError(403, "EBADCSRFTOKEN", "Token CSRF invalide");
    }

    next();
};

module.exports = verifyCsrf;