const express = require('express');
const router = express.Router();
const indexController = require('./index.controller');
const { authenticate } = require('../auth/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Generate index for a journal
router.post('/journals/:journalId/generate', indexController.generateIndex);

// Get index for a journal
router.get('/journals/:journalId', indexController.getIndex);

// Search index
router.get('/journals/:journalId/search', indexController.searchIndex);

module.exports = router;