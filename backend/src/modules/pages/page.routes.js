const express = require('express');
const router = express.Router();
const authMiddleware = require('../auth/auth.middleware');
const pageController = require('./page.controller');

router.use(authMiddleware.authenticate);

// Flat routes (all under /api/pages)
router.post('/copy', pageController.copyPage);
router.get('/:id', pageController.getPageById);
router.put('/:id/content', pageController.updatePageContent);
router.patch('/:id/metadata', pageController.updatePageMetadata);
router.delete('/:id', pageController.deletePage);

module.exports = router;