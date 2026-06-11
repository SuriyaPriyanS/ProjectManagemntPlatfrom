const logger = require('../utils/logger');

module.exports = (err, req, res, next) => {
  logger.error('API Error:', {
    message: err.message,
    stack: err.stack,
    statusCode: err.statusCode,
    details: err.details
  });

  const statusCode = err.statusCode || 500;
  
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'Internal server error';

  if (statusCode < 500) {
    errorCode = err.message || 'BAD_REQUEST';
    message = err.message || 'An error occurred';
  }

  // Override message mappings for clean responses
  if (err.message === 'INVALID_CREDENTIALS') {
    errorCode = 'INVALID_CREDENTIALS';
    message = 'Invalid email or password';
  } else if (err.message === 'UNAUTHORIZED' || err.message.startsWith('UNAUTHORIZED')) {
    errorCode = 'UNAUTHORIZED';
    message = err.message;
  } else if (err.message === 'FORBIDDEN' || err.message.startsWith('FORBIDDEN')) {
    errorCode = 'FORBIDDEN';
    message = err.message;
  } else if (err.message === 'PROJECT_NOT_FOUND') {
    errorCode = 'NOT_FOUND';
    message = 'Project not found';
  } else if (err.message === 'TASK_NOT_FOUND') {
    errorCode = 'NOT_FOUND';
    message = 'Task not found';
  } else if (err.message === 'USER_NOT_FOUND') {
    errorCode = 'NOT_FOUND';
    message = 'User not found';
  } else if (err.message === 'VALIDATION_ERROR') {
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed';
  }

  res.status(statusCode).json({
    success: false,
    error: errorCode,
    message,
    ...(err.details && { details: err.details })
  });
};
