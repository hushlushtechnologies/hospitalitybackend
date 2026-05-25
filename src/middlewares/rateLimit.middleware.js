import rateLimit from 'express-rate-limit';
import config from '../config/index.js';
import ApiResponse from '../utils/ApiResponse.js';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: new ApiResponse(429, null, 'Too many requests from this IP, please try again later.'),
});

// Stricter rate limiter for authentication endpoints (login, register, OTP)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // limit to 15 requests per 15 minutes window
  standardHeaders: true,
  legacyHeaders: false,
  message: new ApiResponse(429, null, 'Too many authentication attempts. Please try again after 15 minutes.'),
});
