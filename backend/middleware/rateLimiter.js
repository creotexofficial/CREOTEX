import rateLimit from 'express-rate-limit';

/**
 * General API Rate Limiter
 * Applied to all /api/ routes to prevent DoS attacks & excessive scraping
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per 15-minute window
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again after 15 minutes.'
  }
});

/**
 * Strict Auth Rate Limiter
 * Applied to /api/auth/login and /api/auth/register to prevent brute-force attacks
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 authentication attempts per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  message: {
    success: false,
    message: 'Security Alert: Too many login/registration attempts from this device. Please wait 15 minutes before retrying.'
  }
});

/**
 * Order Creation Rate Limiter
 * Applied to POST /api/orders to prevent bot order floods & fake inventory locks
 */
export const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 order submissions per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many order requests submitted. Please wait 15 minutes before submitting new orders.'
  }
});

/**
 * CAD Upload Rate Limiter
 */
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many CAD uploads from this IP. Please try again after 15 minutes.'
  }
});

/**
 * Coupon Validation Rate Limiter (prevents coupon code brute-forcing)
 */
export const couponLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many coupon validation attempts. Please wait 15 minutes.'
  }
});

/**
 * Public Order Tracking Rate Limiter (prevents order ID enumeration)
 */
export const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many order tracking lookups. Please wait 15 minutes and try again.'
  }
});

