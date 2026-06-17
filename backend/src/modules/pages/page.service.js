const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class PageService {
  async createPage(journalId, data) {
    // Get last page number
    const lastPage = await prisma.page.findFirst({
      where: { journalId },
      orderBy: { pageNumber: 'desc' }
    });

    const pageNumber = lastPage ? lastPage.pageNumber + 1 : 1;

    return prisma.page.create({
      data: {
        journalId,
        pageNumber,
        date: data.date || new Date(),
        paperType: data.paperType || 'cream_aged',
        content: data.content || { blocks: [] },
        mood: data.mood,
        weather: data.weather,
        location: data.location
      }
    });
  }

  async getPages(journalId, options = {}) {
    const { limit = 50, offset = 0, fromDate, toDate, pageNumber } = options;

    const where = {
      journalId,
      journal: { deletedAt: null }
    };

    if (fromDate) where.date = { gte: new Date(fromDate) };
    if (toDate) where.date = { lte: new Date(toDate) };
    if (pageNumber) where.pageNumber = parseInt(pageNumber);

    const pages = await prisma.page.findMany({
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
    });

    const total = await prisma.page.count({ where });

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

  async updatePageContent(pageId, content, userId) {
    // Verify ownership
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

  async updatePageState(pageId, data, userId) {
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

    // Reorder pages
    await prisma.$transaction([
      prisma.page.delete({ where: { id: pageId } }),
      // Update page numbers for subsequent pages
      prisma.$executeRaw`
        UPDATE pages 
        SET page_number = page_number - 1 
        WHERE journal_id = ${page.journalId} 
        AND page_number > ${page.pageNumber}
      `
    ]);

    return true;
  }

  async getAdjacentPage(journalId, currentPageNumber, direction, userId) {
    const page = await prisma.page.findFirst({
      where: {
        journalId,
        journal: { userId, deletedAt: null },
        pageNumber: direction === 'next' 
          ? { gt: parseInt(currentPageNumber) }
          : { lt: parseInt(currentPageNumber) }
      },
      orderBy: { pageNumber: direction === 'next' ? 'asc' : 'desc' }
    });

    if (!page) {
      throw createError('NOT_FOUND', 'No adjacent page found');
    }

    return page;
  }

  async getPagesByDate(journalId, date, userId) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const pages = await prisma.page.findMany({
      where: {
        journalId,
        journal: { userId, deletedAt: null },
        date: { gte: start, lte: end }
      },
      orderBy: { pageNumber: 'asc' }
    });

    return pages;
  }

  // ====== Utility Methods ======

  calculateWordCount(content) {
    try {
      let text = '';
      if (typeof content === 'string') {
        text = content;
      } else if (content.blocks) {
        text = content.blocks
          .filter(b => b.type === 'text')
          .map(b => b.text)
          .join(' ');
      } else if (content.text) {
        text = content.text;
      }
      return text.split(/\s+/).filter(w => w.length > 0).length;
    } catch (error) {
      return 0;
    }
  }

  async copyPage(pageId, targetJournalId, userId) {
    const sourcePage = await this.getPageById(pageId, userId);
    
    const lastPage = await prisma.page.findFirst({
      where: { journalId: targetJournalId },
      orderBy: { pageNumber: 'desc' }
    });

    const pageNumber = lastPage ? lastPage.pageNumber + 1 : 1;

    return prisma.page.create({
      data: {
        journalId: targetJournalId,
        pageNumber,
        date: new Date(),
        paperType: sourcePage.paperType,
        content: sourcePage.content,
        mood: sourcePage.mood
      }
    });
  }
}

module.exports = new PageService();