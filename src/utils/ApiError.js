class ApiError extends Error {
  constructor(statusCode, errorCode, message, errors = []) {
    super(message);
    this.name = "ApiError";
    this.success = false;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.errors = errors;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
