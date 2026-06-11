class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message || 'VALIDATION_ERROR', 422);
    this.details = details;
  }
}

class UnauthorizedError extends AppError {
  constructor(message) {
    super(message || 'UNAUTHORIZED', 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message) {
    super(message || 'FORBIDDEN', 403);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message || 'NOT_FOUND', 404);
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError
};
