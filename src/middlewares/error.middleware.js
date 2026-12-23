const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const errorCode = err.errorCode || "INTERNAL_SERVER_ERROR";
    const message = err.message || "Erreur interne du serveur";

    return res.status(statusCode).json({
        success: false,
        statusCode,
        errorCode,
        message,
        ...(err.errors?.length ? { errors: err.errors } : {}),
    });
};

module.exports = errorHandler;
