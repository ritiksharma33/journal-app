const express = require('express');
const router = express.Router();
const authMiddleware = require('../auth/auth.middleware');
const pageController = require('./page.controller');

// All page routes require authentication
router.use(authMiddleware.authenticate);

// POST /api/pages/copy - Copy a page to another journal
router.post('/copy', pageController.copyPage);

// GET /api/pages/:id - Get a specific page
router.get('/:id', pageController.getPageById);

// PUT /api/pages/:id/content - Update page content
router.put('/:id/content', pageController.updatePageContent);

// PATCH /api/pages/:id/metadata - Update page metadata
router.patch('/:id/metadata', pageController.updatePageMetadata);

// DELETE /api/pages/:id - Delete a page
router.delete('/:id', pageController.deletePage);

// ====== Journal-specific page routes ======

// GET /api/journals/:journalId/pages - Get all pages in a journal
router.get('/journals/:journalId/pages', pageController.getPages);

// POST /api/journals/:journalId/pages - Create a new page
router.post('/journals/:journalId/pages', pageController.createPage);

// GET /api/journals/:journalId/pages/:pageNumber - Get page by number
router.get('/journals/:journalId/pages/:pageNumber', pageController.getPageByNumber);

// GET /api/journals/:journalId/pages/navigation/:pageNumber/:direction - Get next/prev page
router.get('/journals/:journalId/pages/navigation/:pageNumber/:direction', pageController.getAdjacentPage);

// GET /api/journals/:journalId/pages/date/:date - Get pages by date
router.get('/journals/:journalId/pages/date/:date', pageController.getPagesByDate);

module.exports = router;