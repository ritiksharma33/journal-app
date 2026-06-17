const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');
const { DEFAULT_JOURNAL_CONFIG } = require('./journal.types');

class JournalService {
  async createJournal(userId, data) {
    // Validate journal type
    const config = DEFAULT_JOURNAL_CONFIG[data.type];
    if (data.type && !config) {
      throw createError('VALIDATION_ERROR', 'Invalid journal type');
    }

    // Check if user already has a journal with this name
    const existing = await prisma.journal.findFirst({
      where: {
        userId,
        name: data.name,
        deletedAt: null
      }
    });

    if (existing) {
      throw createError('CONFLICT', 'You already have a journal with this name');
    }

    // Create journal
    const journal = await prisma.journal.create({
      data: {
        userId,
        name: data.name,
        type: data.type || 'DAILY_DIARY',
        coverColor: data.coverColor || config?.coverColor || '#8B7355',
        coverImage: data.coverImage,
        description: data.description
      }
    });

    // Create first page for new journal
    await this.createInitialPage(journal.id, data.type);

    return journal;
  }

  async createInitialPage(journalId, type) {
    const config = DEFAULT_JOURNAL_CONFIG[type] || {};
    
    return prisma.page.create({
      data: {
        journalId,
        pageNumber: 1,
        date: new Date(),
        paperType: config.paperType || 'cream_aged',
        content: {
          type: type || 'DAILY_DIARY',
          blocks: [],
          version: '1.0'
        }
      }
    });
  }

  async getJournals(userId, options = {}) {
    const { limit = 50, offset = 0, type, includeArchived = false } = options;

    const where = {
      userId,
      deletedAt: null,
      ...(type && { type }),
      ...(!includeArchived && { isArchived: false })
    };

    const [journals, total] = await Promise.all([
      prisma.journal.findMany({
        where,
        orderBy: [
          { isFavorite: 'desc' },
          { updatedAt: 'desc' }
        ],
        skip: parseInt(offset),
        take: parseInt(limit),
        include: {
          pages: {
            orderBy: { pageNumber: 'asc' },
            take: 1,
            select: {
              id: true,
              pageNumber: true,
              date: true,
              content: true,
              mood: true
            }
          },
          _count: {
            select: { pages: true }
          }
        }
      }),
      prisma.journal.count({ where })
    ]);

    return {
      journals,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + journals.length < total
      }
    };
  }

  async getJournalById(userId, journalId) {
    const journal = await prisma.journal.findFirst({
      where: {
        id: journalId,
        userId,
        deletedAt: null
      },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          select: {
            id: true,
            pageNumber: true,
            date: true,
            paperType: true,
            isCollapsed: true,
            mood: true,
            weather: true,
            location: true,
            wordCount: true
          }
        },
        indexEntries: {
          orderBy: { startPage: 'asc' }
        },
        _count: {
          select: { pages: true }
        }
      }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    return journal;
  }

  async updateJournal(userId, journalId, data) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    // If name is being updated, check for duplicates
    if (data.name && data.name !== journal.name) {
      const existing = await prisma.journal.findFirst({
        where: {
          userId,
          name: data.name,
          deletedAt: null,
          id: { not: journalId }
        }
      });

      if (existing) {
        throw createError('CONFLICT', 'You already have a journal with this name');
      }
    }

    return prisma.journal.update({
      where: { id: journalId },
      data: {
        name: data.name,
        coverColor: data.coverColor,
        coverImage: data.coverImage,
        description: data.description,
        isFavorite: data.isFavorite,
        isArchived: data.isArchived
      }
    });
  }

  async deleteJournal(userId, journalId, permanent = false) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    if (permanent) {
      // Hard delete
      await prisma.journal.delete({
        where: { id: journalId }
      });
    } else {
      // Soft delete - also soft delete all pages
      await prisma.$transaction([
        prisma.journal.update({
          where: { id: journalId },
          data: { deletedAt: new Date() }
        }),
        prisma.page.updateMany({
          where: { journalId },
          data: { 
            content: { deleted: true }
          }
        })
      ]);
    }

    return true;
  }

  async toggleFavorite(userId, journalId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    return prisma.journal.update({
      where: { id: journalId },
      data: { isFavorite: !journal.isFavorite }
    });
  }

  async archiveJournal(userId, journalId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    return prisma.journal.update({
      where: { id: journalId },
      data: { isArchived: !journal.isArchived }
    });
  }

  async getJournalStats(userId) {
    const [totalJournals, totalPages, byType, wordCount] = await Promise.all([
      prisma.journal.count({ where: { userId, deletedAt: null } }),
      prisma.page.count({ 
        where: { 
          journal: { userId, deletedAt: null }
        } 
      }),
      prisma.journal.groupBy({
        by: ['type'],
        where: { userId, deletedAt: null },
        _count: true
      }),
      prisma.page.aggregate({
        where: { journal: { userId, deletedAt: null } },
        _sum: { wordCount: true }
      })
    ]);

    return {
      totalJournals,
      totalPages,
      totalWords: wordCount._sum.wordCount || 0,
      byType: byType.map(g => ({
        type: g.type,
        count: g._count
      }))
    };
  }
}

module.exports = new JournalService();