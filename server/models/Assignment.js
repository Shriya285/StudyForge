const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day:        { type: Number, required: true },
  assignment: { type: mongoose.Schema.Types.Mixed, required: true },
  difficulty: { type: String, default: 'Medium' },
  createdAt:  { type: Date, default: Date.now }
});

assignmentSchema.index({ userId: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('Assignment', assignmentSchema);