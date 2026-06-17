const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class AuthService {
  constructor() {
    this.bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  }

  async register(email, password, name) {
    // Validate
    if (!email || !password) {
      throw createError('VALIDATION_ERROR', 'Email and password are required');
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      throw createError('CONFLICT', 'User already exists with this email');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, this.bcryptRounds);

    // Create user with transaction
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash: hashedPassword,
          name: name || email.split('@')[0]
        }
      });

      // Create default settings
      await tx.userSettings.create({
        data: { userId: newUser.id }
      });

      return newUser;
    });

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Create session
    await this.createSession(user.id, refreshToken);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken
    };
  }

  async login(email, password, ipAddress, userAgent) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      throw createError('UNAUTHORIZED', 'Invalid credentials');
    }

    if (!user.isActive) {
      throw createError('FORBIDDEN', 'Account is deactivated');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      throw createError('UNAUTHORIZED', 'Invalid credentials');
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Create session
    await this.createSession(user.id, refreshToken, ipAddress, userAgent);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken
    };
  }

  async refreshToken(refreshToken) {
    // Verify refresh token
    const session = await prisma.session.findUnique({
      where: { token: refreshToken },
      include: { user: true }
    });

    if (!session || session.isRevoked || session.expiresAt < new Date()) {
      throw createError('UNAUTHORIZED', 'Invalid or expired refresh token');
    }

    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = this.generateTokens(session.user);

    // Update session
    await prisma.session.update({
      where: { id: session.id },
      data: { token: newRefreshToken, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
    });

    return {
      accessToken,
      refreshToken: newRefreshToken
    };
  }

  async logout(refreshToken) {
    if (!refreshToken) return true;

    await prisma.session.updateMany({
      where: { token: refreshToken },
      data: { isRevoked: true }
    });

    return true;
  }

  async changePassword(userId, oldPassword, newPassword) {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw createError('NOT_FOUND', 'User not found');
    }

    const validPassword = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!validPassword) {
      throw createError('UNAUTHORIZED', 'Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, this.bcryptRounds);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedPassword }
    });

    // Revoke all sessions
    await prisma.session.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true }
    });

    return true;
  }

  generateTokens(user) {
    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const refreshToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
    );

    return { accessToken, refreshToken };
  }

  async createSession(userId, token, ipAddress, userAgent) {
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await prisma.session.create({
      data: {
        userId,
        token,
        expiresAt,
        ipAddress,
        userAgent
      }
    });
  }

  sanitizeUser(user) {
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }
}

module.exports = new AuthService();