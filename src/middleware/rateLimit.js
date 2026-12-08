import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { success: false, message } });

export const authLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Please try again in a few minutes.');
export const contactLimiter = make(60 * 60 * 1000, 15, 'Too many messages sent. Please try again later.');
export const apiLimiter = make(60 * 1000, 300, 'Too many requests.');
