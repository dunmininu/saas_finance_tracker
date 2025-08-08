import { Router } from 'express';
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
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/profile', authenticate, getProfile);

export default router;
