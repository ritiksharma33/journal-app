const express = require('express');
const router = express.Router();
const userController = require('./user.controller');
const { authenticate } = require('../auth/auth.middleware');

// All routes require authentication
router.use(authenticate);

// Get current user profile
router.get('/me', userController.getProfile);

// Update profile
router.patch('/me', userController.updateProfile);

// Change password
router.post('/me/change-password', userController.changePassword);

// Get user settings
router.get('/me/settings', userController.getSettings);

// Update user settings
router.patch('/me/settings', userController.updateSettings);

module.exports = router;