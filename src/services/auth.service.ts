import { PrismaClient } from '@prisma/client';
import { hashPassword, comparePassword, validatePasswordStrength } from '@/utils/crypto.utils';
import { generateTokenPair, verifyRefreshToken } from '@/utils/jwt.utils';
import { logger, logSecurityEvent } from '@/utils/logger.utils';
import { 
  RegisterRequest, 
  LoginRequest, 
  AuthResponse, 
  UserProfile,
  UserRole 
} from '@/types/auth.types';
import { AuthenticationError, ConflictError, ValidationError } from '@/middlewares/error.middleware';

const prisma = new PrismaClient();

export class AuthService {
  // Register new user and tenant
  async register(data: RegisterRequest): Promise<AuthResponse> {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(data.password);
    if (!passwordValidation.isValid) {
      throw new ValidationError(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { email: data.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Create tenant and user in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create tenant
      const tenant = await tx.tenant.create({
        data: {
          name: data.tenantName,
          slug: data.tenantName.toLowerCase().replace(/\s+/g, '-'),
        },
      });

      // Hash password
      const hashedPassword = await hashPassword(data.password);

      // Create user
      const user = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash: hashedPassword,
          firstName: data.firstName,
          lastName: data.lastName,
          role: 'admin' as UserRole, // First user is admin
          tenantId: tenant.id,
          isActive: true,
        },
      });

      return { user, tenant };
    });

    // Generate tokens
    const tokens = generateTokenPair({
      userId: result.user.id,
      tenantId: result.tenant.id,
      email: result.user.email,
      role: result.user.role,
    });

    // Log security event
    logSecurityEvent('user_registered', {
      userId: result.user.id,
      tenantId: result.tenant.id,
      email: result.user.email,
    });

    logger.info('User registered successfully', {
      userId: result.user.id,
      tenantId: result.tenant.id,
      email: result.user.email,
    });

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        role: result.user.role,
        tenantId: result.tenant.id,
      },
      tokens,
    };
  }

  // Login user
  async login(data: LoginRequest): Promise<AuthResponse> {
    // Find user with tenant
    const user = await prisma.user.findFirst({
      where: { 
        email: data.email.toLowerCase(),
        isActive: true,
      },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await comparePassword(data.password, user.passwordHash);
    if (!isPasswordValid) {
      logSecurityEvent('failed_login', {
        email: data.email,
        ip: 'unknown', // Will be set by middleware
      });
      throw new AuthenticationError('Invalid email or password');
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Generate tokens
    const tokens = generateTokenPair({
      userId: user.id,
      tenantId: user.tenant.id,
      email: user.email,
      role: user.role,
    });

    // Log security event
    logSecurityEvent('user_logged_in', {
      userId: user.id,
      tenantId: user.tenant.id,
      email: user.email,
    });

    logger.info('User logged in successfully', {
      userId: user.id,
      tenantId: user.tenant.id,
      email: user.email,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenant.id,
      },
      tokens,
    };
  }

  // Refresh access token
  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = verifyRefreshToken(refreshToken);
      
      // Check if user still exists and is active
      const user = await prisma.user.findFirst({
        where: {
          id: payload.userId,
          isActive: true,
        },
        include: {
          tenant: true,
        },
      });

      if (!user) {
        throw new AuthenticationError('User not found or inactive');
      }

      // Generate new access token
      const accessToken = generateTokenPair({
        userId: user.id,
        tenantId: user.tenant.id,
        email: user.email,
        role: user.role,
      }).accessToken;

      logger.info('Token refreshed successfully', {
        userId: user.id,
        tenantId: user.tenant.id,
      });

      return { accessToken };
    } catch (error) {
      throw new AuthenticationError('Invalid refresh token');
    }
  }

  // Get user profile
  async getUserProfile(userId: string): Promise<UserProfile> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      throw new AuthenticationError('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      tenantId: user.tenant.id,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  // Logout user (invalidate refresh token)
  async logout(userId: string): Promise<void> {
    // In a real implementation, you would add the refresh token to a blacklist
    // For now, we'll just log the logout event
    logSecurityEvent('user_logged_out', {
      userId,
    });

    logger.info('User logged out', { userId });
  }
}
