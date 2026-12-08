import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = (windowMs, limit, message) => rateLimit({
  windowMs, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: message },
});

export const globalLimiter = make(15 * 60 * 1000, 600, 'Too many requests, please try again later');
export const authLimiter = make(15 * 60 * 1000, 20, 'Too many login attempts, please try again later');
const uploadLimit = make(60 * 60 * 1000, 30, 'Upload limit reached, please try again later');
// Staff upload whole catalogues of artifact photos, so only visitors are limited (30 / hour).
export const uploadLimiter = (req, res, next) => (['staff', 'super_admin'].includes(req.user?.role) ? next() : uploadLimit(req, res, next));
export const contactLimiter = make(60 * 60 * 1000, 5, 'Too many messages, please try again later');
