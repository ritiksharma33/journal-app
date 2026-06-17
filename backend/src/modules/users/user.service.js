const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class UserService {
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        createdAt: true,
        lastLoginAt: true
      }
    });
    if (!user) throw createError('NOT_FOUND', 'User not found');
    return user;
  }

  async updateProfile(userId, data) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        avatar: data.avatar
      },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true
      }
    });
  }

  async changePassword(userId, oldPassword, newPassword) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw createError('NOT_FOUND', 'User not found');

    const valid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!valid) throw createError('UNAUTHORIZED', 'Current password is incorrect');

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashed }
    });

    // Invalidate all sessions
    await prisma.session.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true }
    });

    return true;
  }

  async getSettings(userId) {
    const settings = await prisma.userSettings.findUnique({
      where: { userId }
    });
    if (!settings) throw createError('NOT_FOUND', 'Settings not found');
    return settings;
  }

  async updateSettings(userId, data) {
    return prisma.userSettings.update({
      where: { userId },
      data: {
        defaultPaper: data.defaultPaper,
        defaultPen: data.defaultPen,
        handwritingFont: data.handwritingFont,
        theme: data.theme,
        language: data.language,
        timezone: data.timezone,
        emailReminders: data.emailReminders,
        pushReminders: data.pushReminders
      }
    });
  }
}

module.exports = new UserService();