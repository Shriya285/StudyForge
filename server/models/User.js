const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  level: {
    type: String,
    enum: [
      'Middle School',
      '9th Grade',
      '10th Grade',
      '11th Grade',
      '12th Grade',
      'College',
      'Self-Taught',
      'Professional'
    ],
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  customSubject: {
    type: String,
    default: ''
  },
  goal: {
    type: String,
    required: true
  },
  learningStyle: {
    type: String,
    required: true
  },
  customLearningStyle: {
    type: String,
    default: ''
  },
  currentDay: {
    type: Number,
    default: 1
  },
  totalDays: {
    type: Number,
    default: 90
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  difficultyAutoAdapt: {
    type: Boolean,
    default: true
  },
});

// Hash password before saving
UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare passwords on login
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);