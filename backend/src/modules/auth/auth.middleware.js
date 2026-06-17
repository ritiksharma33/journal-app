const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class AuthMiddleware {
  async authenticate(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw createError('UNAUTHORIZED', 'No token provided');
      }

      const token = authHeader.split(' ')[1];

      // Verify JWT
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (error) {
        throw createError('UNAUTHORIZED', 'Invalid or expired token');
      }

      // Check if session exists and is valid
      const session = await prisma.session.findFirst({
        where: {
          userId: decoded.id,
          isRevoked: false,
          expiresAt: { gt: new Date() }
        }
      });

      if (!session) {
        throw createError('UNAUTHORIZED', 'Session expired or invalid');
      }

      // Get user
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { settings: true }
      });

      if (!user || !user.isActive) {
        throw createError('FORBIDDEN', 'User account is not active');
      }

      // Attach user to request
      req.user = user;
      req.userId = user.id;
      req.sessionId = session.id;

      next();
    } catch (error) {
      next(error);
    }
  }

  optionalAuth(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
      }
      next();
    } catch (error) {
      next(); // Continue without auth
    }
  }

  requireRoles(roles) {
    return (req, res, next) => {
      if (!req.user) {
        return next(createError('UNAUTHORIZED', 'Authentication required'));
      }

      // Add role check logic here when roles are implemented
      next();
    };
  }
}

module.exports = new AuthMiddleware();