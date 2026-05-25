import config from '../config/index.js';
import logger from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

export const errorHandler = (err, req, res, next) => {
  let error = err;

  // If the error is not an instance of the custom ApiError, standardize it.
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  // Handle Mongoose duplicate key errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate field value entered: ${field}. Please use another value.`;
    error = new ApiError(400, message);
  }

  // Handle Mongoose CastError (e.g. invalid ObjectIds)
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = new ApiError(404, message);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new ApiError(401, 'Invalid authentication token. Please sign in again.');
  }

  if (err.name === 'TokenExpiredError') {
    error = new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  const response = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    ...(config.env === 'development' && { stack: error.stack }),
  };

  // Log error event with details using Winston
  logger.error(
    `[${req.method}] ${req.originalUrl} - StatusCode: ${error.statusCode} - Message: ${error.message}`
  );
  if (config.env === 'development' && error.stack) {
    logger.debug(error.stack);
  }

  res.status(error.statusCode).json(response);
};
