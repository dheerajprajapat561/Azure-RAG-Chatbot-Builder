// ============================================================================
// RATE LIMITING MIDDLEWARE
// ============================================================================

import rateLimit from 'express-rate-limit';
import { RedisCache } from '../config/redis';

const cache = new RedisCache();

// General API rate limiter
export const rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
      statusCode: 429,
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiter for expensive operations (RAG queries)
export const strictRateLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: 10,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Query limit exceeded. Please wait before making more requests',
      statusCode: 429,
    },
  },
});

// Document upload rate limiter
export const uploadRateLimiter = rateLimit({
  windowMs: 3600000, // 1 hour
  max: 50,
  message: {
    success: false,
    error: {
      code: 'UPLOAD_LIMIT_EXCEEDED',
      message: 'Upload limit exceeded. Please try again later',
      statusCode: 429,
    },
  },
});
