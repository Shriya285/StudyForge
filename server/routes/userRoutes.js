const express = require('express');
const router = express.Router();
const { createUser, getUser, getUserProgress } = require('../controllers/userController');

// Create a new user profile
router.post('/users', createUser);

// Get a user profile
router.get('/users/:id', getUser);

// Get a user's progress
router.get('/users/:id/progress', getUserProgress);

module.exports = router;