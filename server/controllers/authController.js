const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Progress = require('../models/Progress');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const {
      name, email, password, level,
      subject, customSubject, goal,
      learningStyle, customLearningStyle
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Create user
    const user = await User.create({
      name, email, password, level,
      subject, customSubject: customSubject || '',
      goal, learningStyle,
      customLearningStyle: customLearningStyle || ''
    });

    // Create progress record
    await Progress.create({ userId: user._id });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        level: user.level,
        subject: user.subject,
        goal: user.goal,
        learningStyle: user.learningStyle,
        currentDay: user.currentDay
      }
    });
  } catch (error) {
    console.error('Register error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        level: user.level,
        subject: user.subject,
        goal: user.goal,
        learningStyle: user.learningStyle,
        currentDay: user.currentDay
      }
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/auth/me (get current logged in user)
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    console.error('Get me error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { register, login, getMe };