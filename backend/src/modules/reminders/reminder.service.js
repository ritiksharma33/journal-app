const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

// Ebbinghaus Forgetting Curve - Review intervals (in days)
const EBBINGHAUS_INTERVALS = {
  0: 1,   // First review: 1 day
  1: 3,   // Second review: 3 days
  2: 7,   // Third review: 7 days
  3: 14,  // Fourth review: 14 days
  4: 30   // Fifth review: 30 days
};

class ReminderService {
  async createReminder(userId, data) {
    const reminder = await prisma.reminder.create({
      data: {
        userId,
        journalId: data.journalId,
        pageId: data.pageId,
        title: data.title,
        description: data.description,
        dueDate: new Date(data.dueDate),
        priority: data.priority || 0,
        repeatSchedule: data.repeatSchedule,
        // Initialize for Ebbinghaus curve
        revisionStage: 0,
        nextReview: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 24 * 60 * 60 * 1000)
      }
    });

    return reminder;
  }

  async getReminders(userId, options = {}) {
    const { 
      limit = 50, 
      offset = 0, 
      isCompleted = false,
      dueDate,
      priority
    } = options;

    const where = {
      userId,
      isDeleted: false,
      ...(typeof isCompleted === 'boolean' && { isCompleted })
    };

    if (dueDate) {
      const start = new Date(dueDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setHours(23, 59, 59, 999);
      where.dueDate = { gte: start, lte: end };
    }

    if (priority !== undefined) {
      where.priority = parseInt(priority);
    }

    const reminders = await prisma.reminder.findMany({
      where,
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' }
      ],
      skip: parseInt(offset),
      take: parseInt(limit),
      include: {
        journal: {
          select: { id: true, name: true, type: true }
        },
        page: {
          select: { id: true, pageNumber: true }
        }
      }
    });

    const total = await prisma.reminder.count({ where });

    return {
      reminders,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + reminders.length < total
      }
    };
  }

  async getRemindersForReview(userId) {
    const now = new Date();
    
    const reminders = await prisma.reminder.findMany({
      where: {
        userId,
        isDeleted: false,
        isCompleted: false,
        nextReview: { lte: now }
      },
      orderBy: { nextReview: 'asc' },
      include: {
        journal: {
          select: { id: true, name: true }
        }
      }
    });

    return reminders;
  }

  async reviewReminder(reminderId, userId) {
    const reminder = await prisma.reminder.findFirst({
      where: { id: reminderId, userId, isDeleted: false }
    });

    if (!reminder) {
      throw createError('NOT_FOUND', 'Reminder not found');
    }

    // Update Ebbinghaus stage
    const nextStage = reminder.revisionStage + 1;
    const isComplete = nextStage >= Object.keys(EBBINGHAUS_INTERVALS).length;

    // Calculate next review date using Ebbinghaus curve
    const interval = EBBINGHAUS_INTERVALS[reminder.revisionStage] || 1;
    const nextReview = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

    return prisma.reminder.update({
      where: { id: reminderId },
      data: {
        revisionStage: nextStage,
        lastReviewed: new Date(),
        nextReview: nextReview,
        reviewCount: { increment: 1 },
        ...(isComplete && { isCompleted: true, completedAt: new Date() })
      }
    });
  }

  async completeReminder(reminderId, userId) {
    const reminder = await prisma.reminder.findFirst({
      where: { id: reminderId, userId, isDeleted: false }
    });

    if (!reminder) {
      throw createError('NOT_FOUND', 'Reminder not found');
    }

    return prisma.reminder.update({
      where: { id: reminderId },
      data: {
        isCompleted: true,
        completedAt: new Date()
      }
    });
  }

  async deleteReminder(reminderId, userId) {
    const reminder = await prisma.reminder.findFirst({
      where: { id: reminderId, userId }
    });

    if (!reminder) {
      throw createError('NOT_FOUND', 'Reminder not found');
    }

    return prisma.reminder.update({
      where: { id: reminderId },
      data: { isDeleted: true }
    });
  }

  // ====== Scheduled Jobs ======

  async processDueReminders() {
    const now = new Date();
    
    const reminders = await prisma.reminder.findMany({
      where: {
        isDeleted: false,
        isCompleted: false,
        dueDate: { lte: now }
      },
      include: {
        user: {
          select: { email: true, name: true }
        }
      }
    });

    // Process each reminder
    for (const reminder of reminders) {
      // Update next review date
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          nextReview: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        }
      });

      // Send notification (would be handled by a separate service)
      // await emailService.sendReminderEmail(reminder);
    }

    return reminders;
  }

  // ====== Utility ======

  getEbbinghausSchedule(initialDate, stage) {
    const intervals = [];
    let currentDate = new Date(initialDate);
    
    for (let i = 0; i < Object.keys(EBBINGHAUS_INTERVALS).length; i++) {
      const interval = EBBINGHAUS_INTERVALS[i];
      currentDate = new Date(currentDate.getTime() + interval * 24 * 60 * 60 * 1000);
      intervals.push(currentDate);
    }
    
    return intervals;
  }
}

module.exports = new ReminderService();