import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { RegisterRequest, LoginRequest, AuthResponse } from '../types/auth';
import { generateToken } from '../utils/jwt';
import { validateEmail, validatePassword } from '../utils/validation';
import redisService from './redisService';

const prisma = new PrismaClient();

export class AuthService {
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const { email, password, firstName, lastName } = data;

    // Validate input
    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }

    if (!firstName.trim() || !lastName.trim()) {
      throw new Error('First name and last name are required');
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim()
      }
    });

    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    // Store token and session in Redis
    await redisService.storeToken(user.id, token);
    await redisService.storeUserSession(user.id, {
      userId: user.id,
      email: user.email,
      role: user.role,
      loginTime: new Date()
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      },
      token
    };
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const { email, password } = data;

    // Validate input
    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    if (!password) {
      throw new Error('Password is required');
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Revoke existing tokens
    await redisService.revokeUserTokens(user.id);

    // Generate new token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    // Store token and session in Redis
    await redisService.storeToken(user.id, token);
    await redisService.storeUserSession(user.id, {
      userId: user.id,
      email: user.email,
      role: user.role,
      loginTime: new Date()
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      },
      token
    };
  }

  async logout(userId: string, token: string): Promise<void> {
    // Blacklist current token
    await redisService.blacklistToken(token);
    
    // Delete user session
    await redisService.deleteUserSession(userId);
    
    // Invalidate user cache
    await redisService.invalidateUserCache(userId);
  }

  async getProfile(userId: string) {
    // Try to get from cache first
    const cachedSession = await redisService.getUserSession(userId);
    if (cachedSession) {
      // Refresh session
      await redisService.storeUserSession(userId, {
        ...cachedSession,
        lastActivity: new Date()
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        isActive: true,
        createdAt: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }
}
