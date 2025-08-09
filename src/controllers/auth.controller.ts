import { Request, Response, NextFunction } from 'express';
import { config } from '@/config/environment';
import { AuthService } from '@/services/auth.service';
import { registerSchema, loginSchema, refreshTokenSchema } from '@/types/auth.types';
import { asyncHandler } from '@/middlewares/error.middleware';
import { logger } from '@/utils/logger.utils';

const authService = new AuthService();

function isValidCookieDomain(domain: string | undefined): boolean {
  if (!domain) return false;
  const trimmed = domain.trim();
  if (!trimmed) return false;
  // Disallow localhost patterns, loopback, IPs, ports
  if (trimmed === 'localhost' || trimmed.includes('localhost')) return false;
  if (trimmed === '127.0.0.1' || trimmed === '::1') return false;
  if (trimmed.includes(':')) return false; // contains a port or scheme
  // Disallow pure IP v4
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(trimmed)) return false;
  // Disallow IPv6 literals
  if (/^[a-f0-9:]+$/i.test(trimmed)) return false;
  // Require at least one dot to avoid bare hostnames
  if (!trimmed.includes('.')) return false;
  // Basic invalid char check (cookie lib validates too, we pre-filter)
  if (/\s/.test(trimmed)) return false;
  return true;
}

function buildCookieBaseOptions() {
  return {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: config.COOKIE_SAMESITE as any,
    path: '/',
  } as any;
}

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user and tenant
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - firstName
 *               - lastName
 *               - tenantName
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               tenantName:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     email:
 *                       type: string
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     role:
 *                       type: string
 *                     tenantId:
 *                       type: string
 *                 tokens:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *       400:
 *         description: Validation error
 *       409:
 *         description: User already exists
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const validatedData = registerSchema.parse(req.body);
  
  const result = await authService.register(validatedData);
  
  logger.info('User registration successful', {
    userId: result.user.id,
    tenantId: result.user.tenantId,
    email: result.user.email,
  });

  if (config.COOKIE_AUTH_ENABLED) {
    const accessCookie = config.ACCESS_TOKEN_COOKIE_NAME;
    const refreshCookie = config.REFRESH_TOKEN_COOKIE_NAME;
    const baseOpts: any = buildCookieBaseOptions();
    const withDomain = isValidCookieDomain(config.COOKIE_DOMAIN)
      ? { ...baseOpts, domain: config.COOKIE_DOMAIN }
      : baseOpts;
    res
      .cookie(accessCookie, result.tokens.accessToken, withDomain)
      .cookie(refreshCookie, result.tokens.refreshToken, withDomain)
      .status(201)
      .json({
        message: 'User registered successfully',
        data: { user: result.user },
      });
    return;
  }
  res.status(201).json({ message: 'User registered successfully', data: result });
});

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *                 tokens:
 *                   type: object
 *       401:
 *         description: Invalid credentials
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const validatedData = loginSchema.parse(req.body);
  
  const result = await authService.login(validatedData);
  
  logger.info('User login successful', {
    userId: result.user.id,
    tenantId: result.user.tenantId,
    email: result.user.email,
  });

  if (config.COOKIE_AUTH_ENABLED) {
    const accessCookie = config.ACCESS_TOKEN_COOKIE_NAME;
    const refreshCookie = config.REFRESH_TOKEN_COOKIE_NAME;
    const baseOpts: any = buildCookieBaseOptions();
    const withDomain = isValidCookieDomain(config.COOKIE_DOMAIN)
      ? { ...baseOpts, domain: config.COOKIE_DOMAIN }
      : baseOpts;
    res
      .cookie(accessCookie, result.tokens.accessToken, withDomain)
      .cookie(refreshCookie, result.tokens.refreshToken, withDomain)
      .status(200)
      .json({ message: 'Login successful', data: { user: result.user } });
    return;
  }
  res.status(200).json({ message: 'Login successful', data: result });
});

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *       401:
 *         description: Invalid refresh token
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = refreshTokenSchema.parse(req.body);
  
  const result = await authService.refreshToken(refreshToken);
  
  logger.info('Token refresh successful', {
    tokenType: 'refresh',
  });

  if (config.COOKIE_AUTH_ENABLED) {
    const accessCookie = config.ACCESS_TOKEN_COOKIE_NAME;
    const baseOpts: any = buildCookieBaseOptions();
    const withDomain = isValidCookieDomain(config.COOKIE_DOMAIN)
      ? { ...baseOpts, domain: config.COOKIE_DOMAIN }
      : baseOpts;
    res
      .cookie(accessCookie, result.accessToken, withDomain)
      .status(200)
      .json({ message: 'Token refreshed successfully', data: {} });
    return;
  }
  res.status(200).json({ message: 'Token refreshed successfully', data: result });
});

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Authentication required
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({
      error: 'Authentication required',
    });
    return;
  }

  await authService.logout(req.user.userId);
  
  logger.info('User logout successful', {
    userId: req.user.userId,
  });

  if (config.COOKIE_AUTH_ENABLED) {
    const accessCookie = config.ACCESS_TOKEN_COOKIE_NAME;
    const refreshCookie = config.REFRESH_TOKEN_COOKIE_NAME;
    const clearBase: any = { path: '/' };
    const clearOpts: any = isValidCookieDomain(config.COOKIE_DOMAIN)
      ? { ...clearBase, domain: config.COOKIE_DOMAIN }
      : clearBase;
    res
      .clearCookie(accessCookie, clearOpts)
      .clearCookie(refreshCookie, clearOpts)
      .status(200)
      .json({ message: 'Logout successful' });
    return;
  }
  res.status(200).json({ message: 'Logout successful' });
  return;
});

/**
 * @swagger
 * /api/v1/auth/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *       401:
 *         description: Authentication required
 */
export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required',
    });
  }

  const profile = await authService.getUserProfile(req.user.userId);
  
  logger.info('User profile retrieved', {
    userId: req.user.userId,
  });

  return res.status(200).json({
    message: 'Profile retrieved successfully',
    data: profile,
  });
});
