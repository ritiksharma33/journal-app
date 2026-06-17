const express = require('express');
const router = express.Router();
const authMiddleware = require('../auth/auth.middleware');
const journalController = require('./journal.controller');
const pageController = require('../pages/page.controller'); // 👈 Import page controller

// All journal routes require authentication
router.use(authMiddleware.authenticate);

// Journal CRUD
router.get('/', journalController.getJournals);
router.get('/stats', journalController.getJournalStats);
router.post('/', journalController.createJournal);
router.get('/:id', journalController.getJournalById);
router.put('/:id', journalController.updateJournal);
router.delete('/:id', journalController.deleteJournal);
router.post('/:id/favorite', journalController.toggleFavorite);
router.post('/:id/archive', journalController.archiveJournal);

// =============================================
// 🆕 Nested Page Routes (RESTful)
// =============================================

// GET /api/journals/:journalId/pages – List pages
router.get('/:journalId/pages', pageController.getPages);

// POST /api/journals/:journalId/pages – Create a new page
router.post('/:journalId/pages', pageController.createPage);

// GET /api/journals/:journalId/pages/:pageNumber – Get page by number
router.get('/:journalId/pages/:pageNumber', pageController.getPageByNumber);

// GET /api/journals/:journalId/pages/navigation/:pageNumber/:direction – Navigate
router.get('/:journalId/pages/navigation/:pageNumber/:direction', pageController.getAdjacentPage);

// GET /api/journals/:journalId/pages/date/:date – Get pages by date
router.get('/:journalId/pages/date/:date', pageController.getPagesByDate);

module.exports = router;