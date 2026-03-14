const express = require('express');
const router = express.Router();
const {
  getLessonByDay,
  evaluateAssignment,
  getWeeklyChallenge,
  getProgress,
  getSubmissionByDay,
  getLessonHistory,
  getNote,      // ← add
  saveNote,
  getAssignment, // ← add
  submitAssignment // ← add
  
} = require('../controllers/aiController');

// Lesson route
// GET /api/lesson/:day
router.get('/lesson/:day', getLessonByDay);
router.get('/lessons', getLessonHistory);
// Code evaluation route
// POST /api/assignment/evaluate
router.post('/assignment/evaluate', evaluateAssignment);

// Weekly challenge route
// GET /api/challenge/:week
router.get('/challenge/:week', getWeeklyChallenge);

router.get('/progress', getProgress);
router.get('/submission/:day', getSubmissionByDay);

router.get('/notes/:day', getNote);
router.post('/notes/:day', saveNote);

// Assignment routes
router.get('/assignment/:day', getAssignment)
router.post('/assignment/submit', submitAssignment)

module.exports = router;