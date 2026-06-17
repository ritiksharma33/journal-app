const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');
const { JOURNAL_TYPES, DEFAULT_JOURNAL_CONFIG } = require('./journal.types');

class JournalService {
  async createJournal(userId, data) {
    const journal = await prisma.journal.create({
      data: {
        userId,
        name: data.name,
        type: data.type || 'DAILY_DIARY',
        coverColor: data.coverColor || DEFAULT_JOURNAL_CONFIG[data.type]?.coverColor || '#8B7355',
        description: data.description,
        ...this.getJournalDefaults(data.type)
      }
    });

    // Create first page for new journal
    await this.createInitialPage(journal.id, data.type);

    return journal;
  }

  getJournalDefaults(type) {
    const config = DEFAULT_JOURNAL_CONFIG[type];
    if (!config) return {};

    return {
      // You can set default properties based on journal type
    };
  }

  async createInitialPage(journalId, type) {
    const defaults = DEFAULT_JOURNAL_CONFIG[type] || {};

    return prisma.page.create({
      data: {
        journalId,
        pageNumber: 1,
        date: new Date(),
        paperType: defaults.paperType || 'cream_aged',
        content: {
          type: type,
          // Empty initial state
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

    const journals = await prisma.journal.findMany({
      where,
      orderBy: [
        { isFavorite: 'desc' },
        { updatedAt: 'desc' }
      ],
      skip: offset,
      take: limit,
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
    });

    return journals;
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
      where: { id: journalId, userId }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    return prisma.journal.update({
      where: { id: journalId },
      data: {
        name: data.name,
        coverColor: data.coverColor,
        description: data.description,
        isFavorite: data.isFavorite,
        ...(data.isArchived && { isArchived: data.isArchived })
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
      // Soft delete
      await prisma.journal.update({
        where: { id: journalId },
        data: { deletedAt: new Date() }
      });
    }

    return true;
  }

  // ====== Special Features ======

  async generateIndex(journalId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, type: 'RAP_BOOK' }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Rap book not found or wrong type');
    }

    const pages = await prisma.page.findMany({
      where: { journalId },
      orderBy: { pageNumber: 'asc' },
      select: {
        pageNumber: true,
        content: true,
        date: true
      }
    });

    // Extract topics from content
    const indexEntries = [];
    let currentTopic = null;
    let startPage = null;
    let topicDescriptions = [];

    for (const page of pages) {
      const content = page.content;
      
      // Look for topic markers in the content
      // This could be "#Topic:" or "##" or other markers
      const textContent = this.extractTextFromContent(content);
      const lines = textContent.split('\n');

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('# ')) {
          // Found a new topic
          if (currentTopic && startPage) {
            indexEntries.push({
              journalId,
              topic: currentTopic,
              startPage,
              endPage: page.pageNumber - 1,
              description: topicDescriptions.join(' ').substring(0, 500)
            });
          }
          currentTopic = trimmed.substring(2).trim();
          startPage = page.pageNumber;
          topicDescriptions = [];
        } else if (currentTopic && trimmed.length > 0) {
          topicDescriptions.push(trimmed);
        }
      }
    }

    // Add last topic
    if (currentTopic && startPage) {
      indexEntries.push({
        journalId,
        topic: currentTopic,
        startPage,
        endPage: pages[pages.length - 1]?.pageNumber || startPage,
        description: topicDescriptions.join(' ').substring(0, 500)
      });
    }

    // Clear existing index
    await prisma.journalIndex.deleteMany({
      where: { journalId }
    });

    // Save new index
    if (indexEntries.length > 0) {
      await prisma.journalIndex.createMany({
        data: indexEntries
      });
    }

    return indexEntries;
  }

  extractTextFromContent(content) {
    // Extract text from the complex content structure
    // This is a simplified version
    if (typeof content === 'string') return content;
    if (content.text) return content.text;
    if (content.blocks) {
      return content.blocks
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('\n');
    }
    return '';
  }

  async getJournalStats(userId) {
    const stats = await prisma.$transaction([
      prisma.journal.count({ where: { userId, deletedAt: null } }),
      prisma.page.count({ 
        where: { 
          journal: { userId },
          journal: { deletedAt: null }
        } 
      }),
      prisma.journal.groupBy({
        by: ['type'],
        where: { userId, deletedAt: null },
        _count: true
      })
    ]);

    return {
      totalJournals: stats[0],
      totalPages: stats[1],
      byType: stats[2].map(g => ({
        type: g.type,
        count: g._count
      }))
    };
  }
}

module.exports = new JournalService();