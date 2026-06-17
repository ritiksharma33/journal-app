const express = require('express');
const router = express.Router();
const authMiddleware = require('../auth/auth.middleware');
const journalController = require('./journal.controller');

// All journal routes require authentication
router.use(authMiddleware.authenticate);

// GET /api/journals - Get all journals
router.get('/', journalController.getJournals);

// GET /api/journals/stats - Get journal statistics
router.get('/stats', journalController.getJournalStats);

// POST /api/journals - Create a new journal
router.post('/', journalController.createJournal);

// GET /api/journals/:id - Get a specific journal
router.get('/:id', journalController.getJournalById);

// PUT /api/journals/:id - Update a journal
router.put('/:id', journalController.updateJournal);

// DELETE /api/journals/:id - Delete a journal
router.delete('/:id', journalController.deleteJournal);

// POST /api/journals/:id/favorite - Toggle favorite
router.post('/:id/favorite', journalController.toggleFavorite);

// POST /api/journals/:id/archive - Toggle archive
router.post('/:id/archive', journalController.archiveJournal);

module.exports = router;