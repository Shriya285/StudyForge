const { generateLesson, evaluateCode, generateWeeklyChallenge,generateAssignment } = require('../services/geminiService');
const User = require('../models/User');
const Lesson = require('../models/Lesson');
const Submission = require('../models/Submission');
const Progress = require('../models/Progress');
const WeeklyChallenge = require('../models/Challenge');
const Note = require('../models/Note');
const Assignment = require('../models/Assignment');

const mongoose = require('mongoose');
// Helper to extract score from Gemini feedback
const extractScore = (feedback) => {
  const match = feedback.match(/SCORE:\s*(\d+(\.\d+)?)\s*\/\s*10/i);
  return match ? parseFloat(match[1]) : 0;
};

// GET /api/lesson/:day?userId=xxx
const getLessonByDay = async (req, res) => {
  try {
    const { day } = req.params;
    const { userId } = req.query;

    // Get user profile
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Check if lesson already exists in MongoDB
    const existingLesson = await Lesson.findOne({ userId, day: Number(day) });
    if (existingLesson) {
      console.log(`Returning saved lesson for Day ${day}`);
      return res.json({ 
        success: true, 
        day, 
        lesson: existingLesson.content, 
        topic: existingLesson.topic,   // ← return topic
        cached: true 
      });
    }

    // Extract topic from lesson content
    const extractTopic = (content) => {
      const match = content.match(/TOPIC:\s*\*{0,2}(.+?)\*{0,2}(\n|$)/i)
      return match ? match[1].trim() : `Day ${day} Lesson`
    }

    // Generate new lesson with Gemini
    const lessonContent = await generateLesson(day, user);
    const topic = extractTopic(lessonContent);

    // Save to MongoDB with topic
    await Lesson.create({
      userId,
      day: Number(day),
      content: lessonContent,
      topic,                    // ← save topic
      subject: user.subject
    });

    res.json({ success: true, day, lesson: lessonContent, topic, cached: false });
  } catch (error) {
    console.error('Lesson generation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/assignment/evaluate
const evaluateAssignment = async (req, res) => {
  try {
    const { code, language, userId, day } = req.body;

    if (!code) return res.status(400).json({ success: false, message: 'No code provided' });

    // Get user profile
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Evaluate with Gemini
    const feedback = await evaluateCode(code, language, user);

    // Extract score from feedback
    const score = extractScore(feedback);

    const submissionDay = day || user.currentDay;

    // Check BEFORE saving whether this is the first submission for this day
    const isFirstSubmission = (await Submission.countDocuments({ userId, day: submissionDay })) === 0;

    // Save submission to MongoDB
    await Submission.create({
      userId,
      day: submissionDay,
      code,
      language,
      feedback,
      score
    });

    // Only advance day and update progress counts on the very first submission
    if (isFirstSubmission) {
      await User.findByIdAndUpdate(userId, { $inc: { currentDay: 1 } });
      await Progress.findOneAndUpdate(
        { userId },
        {
          $inc: { totalScore: score, assignmentsCompleted: 1 },
          $set: { lastActivity: Date.now() }
        },
        { upsert: true, new: true }
      );
    } else {
      // Resubmission: update score but don't change counts or advance day
      await Progress.findOneAndUpdate(
        { userId },
        { $set: { lastActivity: Date.now() } },
        { upsert: true }
      );
    }

    res.json({ success: true, feedback, score });
  } catch (error) {
    console.error('Code evaluation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/challenge/:week?userId=xxx
const getWeeklyChallenge = async (req, res) => {
  try {
    const { week } = req.params;
    const { userId } = req.query;

    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({ success: false, message: 'User not found' });

    // Check if challenge already exists
    const existingChallenge = await WeeklyChallenge.findOne({
      userId,
      week: Number(week)
    });

    if (existingChallenge) {
      console.log(`Returning saved challenge for Week ${week}`);

      return res.json({
        success: true,
        week,
        challenge: existingChallenge.content,
        cached: true
      });
    }

    // Generate new challenge
    console.log(`Generating challenge for Week ${week}`);

    const challenge = await generateWeeklyChallenge(week, user);

    // Save to MongoDB
    await WeeklyChallenge.create({
      userId,
      week: Number(week),
      content: challenge,
      subject: user.subject
    });

    res.json({
      success: true,
      week,
      challenge,
      cached: false
    });

  } catch (error) {
    console.error('Challenge generation error:', error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }

  
};

const getProgress = async (req, res) => {
  try {
    const { userId } = req.query;

    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({ success: false, message: "User not found" });

    const progress = await Progress.findOne({ userId });

    const submissions = await Submission.countDocuments({ userId });

    res.json({
      success: true,
      currentDay: user.currentDay,
      completedLessons: user.currentDay - 1,
      assignments: submissions,
      weeklyChallenges: Math.floor(user.currentDay / 7),
      totalScore: progress?.totalScore || 0
    });

  } catch (error) {
    console.error("Progress error:", error);
    res.status(500).json({ success: false });
  }
};

// GET /api/submission/:day?userId=xxx
const getSubmissionByDay = async (req, res) => {
  try {
    const { day } = req.params;
    const { userId } = req.query;

    const submission = await Submission.findOne(
      { userId, day: Number(day) },
      null,
      { sort: { createdAt: -1 } } // get latest
    );

    res.json({ success: true, submission: submission || null });
  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/lessons?userId=xxx
const getLessonHistory = async (req, res) => {
  try {
    const { userId } = req.query;

    // ← Fix: deduplicate by day, get most recent per day
    const lessons = await Lesson.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$day', doc: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$doc' } },
      { $sort: { day: 1 } }
    ]);

    res.json({ success: true, lessons });
  } catch (error) {
    console.error('Lesson history error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/notes/:day?userId=xxx
const getNote = async (req, res) => {
  try {
    const { day } = req.params;
    const { userId } = req.query;

    const note = await Note.findOne({ userId, day: Number(day) });
    res.json({ success: true, content: note?.content || '' });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/notes/:day
const saveNote = async (req, res) => {
  try {
    const { day } = req.params;
    const { userId, content } = req.body;

    // Upsert — create if doesn't exist, update if does
    const note = await Note.findOneAndUpdate(
      { userId, day: Number(day) },
      { content, updatedAt: Date.now() },
      { upsert: true, new: true }
    );

    res.json({ success: true, note });
  } catch (error) {
    console.error('Save note error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/assignment/:day?userId=xxx
const getAssignment = async (req, res) => {
  try {
    const { day } = req.params
    const { userId } = req.query

    const user = await User.findById(userId)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    // ✅ Return cached assignment if it exists — never regenerate
    const existingAssignment = await Assignment.findOne({ userId, day: Number(day) })
    if (existingAssignment) {
      console.log(`Returning saved assignment for Day ${day}`)
      const pastSubmission = await Submission.findOne(
        { userId, day: Number(day) },
        null,
        { sort: { createdAt: -1 } }
      )
      return res.json({
        success: true,
        day,
        assignment: existingAssignment.assignment,
        difficulty: existingAssignment.difficulty || user.difficulty,
        pastSubmission: pastSubmission || null,
        cached: true
      })
    }

    // 🔄 Generate only if not yet created for this day
    console.log(`Generating new assignment for Day ${day}`)
    const assignment = await generateAssignment(day, user)

    await Assignment.create({
      userId,
      day: Number(day),
      assignment,
      difficulty: user.difficulty || 'Medium'
    })

    res.json({
      success: true,
      day,
      assignment,
      difficulty: user.difficulty,
      pastSubmission: null,
      cached: false
    })
  } catch (error) {
    console.error('Assignment generation error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// POST /api/assignment/submit (for written + upload types)
const submitAssignment = async (req, res) => {
  try {
    const { userId, day, answer, type, assignmentTitle } = req.body

    const user = await User.findById(userId)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    // Check BEFORE evaluating whether this is the first submission for this day
    const isFirstSubmission = (await Submission.countDocuments({ userId, day: Number(day) })) === 0;

    // Ask Gemini to evaluate the written answer
    const subject = user.customSubject || user.subject
    const prompt = `You are evaluating a ${type} assignment submission.

Student: ${user.name} (${user.level}, studying ${subject})
Assignment: ${assignmentTitle}
Difficulty: ${user.difficulty}

Their answer:
${answer}

Evaluate this response and provide:
CORRECTNESS: (assessment)
DEPTH: (how well they understood the concept)
SUGGESTIONS: (specific improvements)
SCORE: (x/10)
ENCOURAGEMENT: (personalized message for ${user.name})`

    const { GoogleGenerativeAI } = require('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
    const result = await model.generateContent(prompt)
    const feedback = result.response.text()

    // Extract score
    const match = feedback.match(/SCORE:\s*(\d+(\.\d+)?)\s*\/\s*10/i)
    const score = match ? parseFloat(match[1]) : 0

    // Save submission
    await Submission.create({
      userId,
      day: Number(day),
      code: answer,
      language: type,
      feedback,
      score
    })

    // Only advance day and update counts on first submission
    if (isFirstSubmission) {
      await User.findByIdAndUpdate(userId, { $inc: { currentDay: 1 } });
      await Progress.findOneAndUpdate(
        { userId },
        {
          $inc: { totalScore: score, assignmentsCompleted: 1 },
          $set: { lastActivity: Date.now() }
        },
        { upsert: true }
      )
    } else {
      await Progress.findOneAndUpdate(
        { userId },
        { $set: { lastActivity: Date.now() } },
        { upsert: true }
      )
    }

    // Auto-adapt difficulty
    await adaptDifficulty(userId)

    res.json({ success: true, feedback, score })
  } catch (error) {
    console.error('Submit assignment error:', error)
    res.status(500).json({ success: false, message: error.message })
  }
}

// Helper: auto-adapt difficulty based on last 3 scores
const adaptDifficulty = async (userId) => {
  try {
    const user = await User.findById(userId)
    if (!user || !user.difficultyAutoAdapt) return

    // Get last 3 submissions
    const recent = await Submission.find({ userId })
      .sort({ createdAt: -1 })
      .limit(3)

    if (recent.length < 3) return

    const avg = recent.reduce((sum, s) => sum + s.score, 0) / recent.length

    let newDifficulty = user.difficulty
    if (avg >= 8 && user.difficulty !== 'Hard') {
      newDifficulty = user.difficulty === 'Easy' ? 'Medium' : 'Hard'
    } else if (avg <= 4 && user.difficulty !== 'Easy') {
      newDifficulty = user.difficulty === 'Hard' ? 'Medium' : 'Easy'
    }

    if (newDifficulty !== user.difficulty) {
      await User.findByIdAndUpdate(userId, {
        difficulty: newDifficulty,
        difficultyChanged: true,
        difficultyChangedAt: Date.now()
      })
      console.log(`Difficulty adapted for ${user.name}: ${user.difficulty} → ${newDifficulty}`)
    }
  } catch (error) {
    console.error('Adapt difficulty error:', error)
  }
}

module.exports = { getLessonByDay, evaluateAssignment, getWeeklyChallenge, getProgress, getSubmissionByDay, getLessonHistory, getNote, saveNote, getAssignment, submitAssignment };