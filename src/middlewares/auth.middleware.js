import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import User from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const isAuthenticated = asyncHandler(async (req, res, next) => {
  let token;

  // Retrieve token from Authorization Header (Bearer Token)
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } 
  // Fallback: Check refresh/access cookies if present
  else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    throw new ApiError(401, 'Authentication token missing. Please sign in to continue.');
  }

  try {
    // Decode token contents
    const decoded = jwt.verify(token, config.jwt.accessSecret);

    // Fetch user details from database, excluding sensitive password and tokens
    const user = await User.findById(decoded.id).select('+isEmailVerified');

    if (!user) {
      throw new ApiError(401, 'The account linked to this token no longer exists.');
    }

    if (!user.isEmailVerified) {
      throw new ApiError(403, 'Your email has not been verified. Please verify your email first.');
    }

    // Attach user information to request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your access session has expired. Please refresh your token.');
    }
    throw new ApiError(401, 'Invalid authentication token. Please sign in again.');
  }
});
