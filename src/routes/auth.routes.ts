import { Router } from 'express';
import { config } from '@/config/environment';
import { authenticate } from '@/middlewares/auth.middleware';
import {
  register,
  login,
  refreshToken,
  logout,
  getProfile,
} from '@/controllers/auth.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

// Public routes
// CSRF check middleware for cookie-auth mode
const requireCsrfIfCookieAuth = (req: any, res: any, next: any) => {
  if (config.COOKIE_AUTH_ENABLED) {
    const csrf = req.header(config.CSRF_HEADER_NAME);
    if (!csrf) return res.status(403).json({ error: 'Missing CSRF token' });
  }
  next();
};

router.post('/register', requireCsrfIfCookieAuth, register);
router.post('/login', requireCsrfIfCookieAuth, login);
router.post('/refresh', requireCsrfIfCookieAuth, refreshToken);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/profile', authenticate, getProfile);

export default router;
