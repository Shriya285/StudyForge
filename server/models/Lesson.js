const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  day: {
    type: Number,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  topic: {
    type: String,
    default: ''   // ← new field
  },
  subject: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// ← Add unique index to prevent duplicate lessons per user per day
LessonSchema.index({ userId: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('Lesson', LessonSchema);