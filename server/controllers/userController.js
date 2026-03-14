const User = require('../models/User');
const Progress = require('../models/Progress');

// POST /api/users — Create a new user profile
const createUser = async (req, res) => {
  try {
    const { name, level, subject, customSubject, goal, learningStyle, customLearningStyle } = req.body;

    // Create the user
    const user = await User.create({
      name,
      level,
      subject,
      customSubject: customSubject || '',
      goal,
      learningStyle,
      customLearningStyle: customLearningStyle || ''
    });

    // Automatically create a progress record for this user
    await Progress.create({ userId: user._id });

    res.status(201).json({ success: true, user });
  } catch (error) {
    console.error('Create user error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/users/:id — Get a user profile
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.error('Get user error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/users/:id/progress — Get a user's progress
const getUserProgress = async (req, res) => {
  try {
    const progress = await Progress.findOne({ userId: req.params.id });

    if (!progress) {
      return res.status(404).json({ success: false, message: 'Progress not found' });
    }

    res.json({ success: true, progress });
  } catch (error) {
    console.error('Get progress error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createUser, getUser, getUserProgress };