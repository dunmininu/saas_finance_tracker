import { z } from 'zod';

// Registration schema
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  tenantName: z.string().min(1, 'Tenant name is required'),
});

export type RegisterRequest = z.infer<typeof registerSchema>;

// Login schema
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginRequest = z.infer<typeof loginSchema>;

// Refresh token schema
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RefreshTokenRequest = z.infer<typeof refreshTokenSchema>;

// Auth response
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId: string;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

// User profile
export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// JWT payload interface
export interface JWTPayload {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
  type: 'access' | 'refresh';
}

// Role types
export type UserRole = 'admin' | 'user' | 'viewer';

// Permission types
export type Permission = 
  | 'read:transactions'
  | 'write:transactions'
  | 'delete:transactions'
  | 'read:budgets'
  | 'write:budgets'
  | 'delete:budgets'
  | 'read:reports'
  | 'manage:users'
  | 'manage:tenants';

// Role permissions mapping
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'read:transactions',
    'write:transactions',
    'delete:transactions',
    'read:budgets',
    'write:budgets',
    'delete:budgets',
    'read:reports',
    'manage:users',
    'manage:tenants',
  ],
  user: [
    'read:transactions',
    'write:transactions',
    'read:budgets',
    'write:budgets',
    'read:reports',
  ],
  viewer: [
    'read:transactions',
    'read:budgets',
    'read:reports',
  ],
};
