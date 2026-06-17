const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { createError } = require('../../utils/errorFactory');

class IndexService {
  async generateIndex(journalId, userId) {
    // Verify ownership
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId }
    });
    if (!journal) {
      throw createError('NOT_FOUND', 'Journal not found');
    }

    const pages = await prisma.page.findMany({
      where: { journalId },
      orderBy: { pageNumber: 'asc' },
      select: { pageNumber: true, content: true, date: true }
    });

    // Smart index generation based on journal type
    let entries;
    switch (journal.type) {
      case 'RAP_BOOK':
        entries = this.generateRapIndex(pages, journalId);
        break;
      case 'DAILY_DIARY':
        entries = this.generateDiaryIndex(pages, journalId);
        break;
      case 'TRAVEL_LOG':
        entries = this.generateTravelIndex(pages, journalId);
        break;
      default:
        entries = this.generateGenericIndex(pages, journalId);
    }

    // Clear existing index
    await prisma.journalIndex.deleteMany({ where: { journalId } });

    // Save new index
    if (entries.length > 0) {
      await prisma.journalIndex.createMany({ data: entries });
    }

    return entries;
  }

  generateRapIndex(pages, journalId) {
    const entries = [];
    let currentTopic = null;
    let startPage = null;

    for (const page of pages) {
      const text = this.extractText(page.content);
      const lines = text.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        // Detect topic markers: #, Topic:, Verse:, Hook:, Bridge:, Chorus:
        if (this.isTopicMarker(trimmed)) {
          if (currentTopic && startPage) {
            entries.push({
              journalId,
              topic: currentTopic,
              startPage,
              endPage: page.pageNumber - 1
            });
          }
          currentTopic = this.cleanTopic(trimmed);
          startPage = page.pageNumber;
        }
      }
    }

    if (currentTopic && startPage) {
      entries.push({
        journalId,
        topic: currentTopic,
        startPage,
        endPage: pages[pages.length - 1]?.pageNumber || startPage
      });
    }

    // If no topics found, create a default
    if (entries.length === 0) {
      entries.push({
        journalId,
        topic: 'Untitled Rap Collection',
        startPage: 1,
        endPage: pages.length || 1
      });
    }

    return entries;
  }

  generateDiaryIndex(pages, journalId) {
    const entries = [];
    const monthlyGroups = {};
    for (const page of pages) {
      const monthKey = page.date.toISOString().substring(0, 7); // YYYY-MM
      if (!monthlyGroups[monthKey]) monthlyGroups[monthKey] = [];
      monthlyGroups[monthKey].push(page);
    }

    for (const [month, monthPages] of Object.entries(monthlyGroups)) {
      const startPage = monthPages[0].pageNumber;
      const endPage = monthPages[monthPages.length - 1].pageNumber;
      const monthName = new Date(month + '-01').toLocaleString('default', {
        month: 'long',
        year: 'numeric'
      });
      entries.push({
        journalId,
        topic: monthName,
        startPage,
        endPage
      });
    }

    return entries;
  }

  generateTravelIndex(pages, journalId) {
    const entries = [];
    let currentLocation = null;
    let startPage = null;

    for (const page of pages) {
      const location = page.location || this.extractLocation(page.content);
      if (location && location !== currentLocation) {
        if (currentLocation && startPage) {
          entries.push({
            journalId,
            topic: currentLocation,
            startPage,
            endPage: page.pageNumber - 1
          });
        }
        currentLocation = location;
        startPage = page.pageNumber;
      }
    }

    if (currentLocation && startPage) {
      entries.push({
        journalId,
        topic: currentLocation,
        startPage,
        endPage: pages[pages.length - 1]?.pageNumber || startPage
      });
    }

    return entries;
  }

  generateGenericIndex(pages, journalId) {
    const entries = [];
    let currentTopic = null;
    let startPage = null;

    for (const page of pages) {
      const text = this.extractText(page.content);
      const lines = text.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (this.isTitle(trimmed)) {
          if (currentTopic && startPage) {
            entries.push({
              journalId,
              topic: currentTopic,
              startPage,
              endPage: page.pageNumber - 1
            });
          }
          currentTopic = trimmed;
          startPage = page.pageNumber;
        }
      }
    }

    if (currentTopic && startPage) {
      entries.push({
        journalId,
        topic: currentTopic,
        startPage,
        endPage: pages[pages.length - 1]?.pageNumber || startPage
      });
    }

    return entries;
  }

  // ===== Utilities =====

  extractText(content) {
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

  isTopicMarker(text) {
    const markers = ['# ', '## ', 'Topic:', 'Verse ', 'Hook:', 'Bridge:', 'Chorus:'];
    return markers.some(m => text.toLowerCase().startsWith(m.toLowerCase()));
  }

  cleanTopic(text) {
    return text
      .replace(/^[#\s]+/, '')
      .replace(/^(Topic|Verse|Hook|Bridge|Chorus):\s*/i, '')
      .trim();
  }

  isTitle(text) {
    return text.length < 50 && text === text.toUpperCase().trim();
  }

  extractLocation(content) {
    const text = this.extractText(content);
    const lines = text.split('\n');
    for (const line of lines) {
      if (line.toLowerCase().includes('location:') || line.toLowerCase().includes('place:')) {
        return line.split(':')[1]?.trim() || null;
      }
    }
    return null;
  }

  async getIndex(journalId, userId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId }
    });
    if (!journal) throw createError('NOT_FOUND', 'Journal not found');

    return prisma.journalIndex.findMany({
      where: { journalId },
      orderBy: { startPage: 'asc' }
    });
  }

  async searchIndex(journalId, query, userId) {
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId }
    });
    if (!journal) throw createError('NOT_FOUND', 'Journal not found');

    return prisma.journalIndex.findMany({
      where: {
        journalId,
        OR: [
          { topic: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ]
      },
      orderBy: { startPage: 'asc' }
    });
  }
}

module.exports = new IndexService();