const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class PageService {
  async createPage(journalId, userId, data) {
    // Verify journal exists and belongs to user
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    // Get last page number
    const lastPage = await prisma.page.findFirst({
      where: { journalId },
      orderBy: { pageNumber: 'desc' }
    });

    const pageNumber = lastPage ? lastPage.pageNumber + 1 : 1;

    const page = await prisma.page.create({
      data: {
        journalId,
        pageNumber,
        date: data.date ? new Date(data.date) : new Date(),
        paperType: data.paperType || 'cream_aged',
        content: data.content || { blocks: [] },
        mood: data.mood,
        weather: data.weather,
        location: data.location,
        isCollapsed: data.isCollapsed || false
      }
    });

    // Update journal page count
    await prisma.journal.update({
      where: { id: journalId },
      data: { pageCount: { increment: 1 } }
    });

    return page;
  }

  async getPages(journalId, userId, options = {}) {
    const { limit = 50, offset = 0, fromDate, toDate, pageNumber } = options;

    // Verify journal exists and belongs to user
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    const where = { journalId };

    if (fromDate) where.date = { gte: new Date(fromDate) };
    if (toDate) where.date = { lte: new Date(toDate) };
    if (pageNumber) where.pageNumber = parseInt(pageNumber);

    const [pages, total] = await Promise.all([
      prisma.page.findMany({
        where,
        orderBy: { pageNumber: 'asc' },
        skip: parseInt(offset),
        take: parseInt(limit),
        select: {
          id: true,
          pageNumber: true,
          date: true,
          paperType: true,
          content: true,
          isCollapsed: true,
          collapseY: true,
          mood: true,
          weather: true,
          location: true,
          wordCount: true,
          createdAt: true,
          updatedAt: true
        }
      }),
      prisma.page.count({ where })
    ]);

    return {
      pages,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + pages.length < total
      }
    };
  }

  async getPageById(pageId, userId) {
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        journal: { userId, deletedAt: null }
      },
      include: {
        journal: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'Page not found');
    }

    return page;
  }

  async getPageByNumber(journalId, pageNumber, userId) {
    const page = await prisma.page.findFirst({
      where: {
        journalId,
        pageNumber: parseInt(pageNumber),
        journal: { userId, deletedAt: null }
      }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'Page not found');
    }

    return page;
  }

  async updatePageContent(pageId, userId, content) {
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        journal: { userId, deletedAt: null }
      }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'Page not found');
    }

    // Calculate word count
    const wordCount = this.calculateWordCount(content);

    return prisma.page.update({
      where: { id: pageId },
      data: {
        content,
        wordCount,
        updatedAt: new Date()
      }
    });
  }

  async updatePageMetadata(pageId, userId, data) {
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        journal: { userId, deletedAt: null }
      }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'Page not found');
    }

    return prisma.page.update({
      where: { id: pageId },
      data: {
        paperType: data.paperType,
        isCollapsed: data.isCollapsed,
        collapseY: data.collapseY,
        mood: data.mood,
        weather: data.weather,
        location: data.location,
        updatedAt: new Date()
      }
    });
  }

  async deletePage(pageId, userId) {
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        journal: { userId, deletedAt: null }
      }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'Page not found');
    }

    // Reorder pages and delete in transaction
    await prisma.$transaction([
      prisma.page.delete({ where: { id: pageId } }),
      // Update page numbers for subsequent pages
      prisma.$executeRaw`
        UPDATE "Page" 
        SET page_number = page_number - 1 
        WHERE journal_id = ${page.journalId} 
        AND page_number > ${page.pageNumber}
      `,
      // Decrement journal page count
      prisma.journal.update({
        where: { id: page.journalId },
        data: { pageCount: { decrement: 1 } }
      })
    ]);

    return true;
  }

  async getAdjacentPage(journalId, currentPageNumber, direction, userId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    const page = await prisma.page.findFirst({
      where: {
        journalId,
        pageNumber: direction === 'next' 
          ? { gt: parseInt(currentPageNumber) }
          : { lt: parseInt(currentPageNumber) }
      },
      orderBy: { pageNumber: direction === 'next' ? 'asc' : 'desc' }
    });

    if (!page) {
      throw createError('NOT_FOUND', `No ${direction} page found`);
    }

    return page;
  }

  async getPagesByDate(journalId, date, userId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId, deletedAt: null }
    });

    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const pages = await prisma.page.findMany({
      where: {
        journalId,
        date: { gte: start, lte: end }
      },
      orderBy: { pageNumber: 'asc' }
    });

    return pages;
  }

  async copyPage(pageId, targetJournalId, userId) {
    const sourcePage = await this.getPageById(pageId, userId);
    
    // Verify target journal exists
    const targetJournal = await prisma.journal.findFirst({
      where: { id: targetJournalId, userId, deletedAt: null }
    });

    if (!targetJournal) {
      throw createError('NOT_FOUND', 'Target journal not found');
    }

    const lastPage = await prisma.page.findFirst({
      where: { journalId: targetJournalId },
      orderBy: { pageNumber: 'desc' }
    });

    const pageNumber = lastPage ? lastPage.pageNumber + 1 : 1;

    const page = await prisma.page.create({
      data: {
        journalId: targetJournalId,
        pageNumber,
        date: new Date(),
        paperType: sourcePage.paperType,
        content: sourcePage.content,
        mood: sourcePage.mood,
        weather: sourcePage.weather,
        location: sourcePage.location
      }
    });

    // Update journal page count
    await prisma.journal.update({
      where: { id: targetJournalId },
      data: { pageCount: { increment: 1 } }
    });

    return page;
  }

  // ====== Utility Methods ======

  calculateWordCount(content) {
    try {
      let text = '';
      if (typeof content === 'string') {
        text = content;
      } else if (content.blocks) {
        text = content.blocks
          .filter(b => b.type === 'text' || b.type === 'paragraph')
          .map(b => b.text || b.content || '')
          .join(' ');
      } else if (content.text) {
        text = content.text;
      }
      return text.split(/\s+/).filter(w => w.length > 0).length;
    } catch (error) {
      return 0;
    }
  }

  async getPageCount(journalId) {
    return prisma.page.count({
      where: { journalId }
    });
  }

  async getLatestPage(journalId) {
    return prisma.page.findFirst({
      where: { journalId },
      orderBy: { pageNumber: 'desc' }
    });
  }
}

module.exports = new PageService();