const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

// Generate a personalized lesson for a given day
const generateLesson = async (day, user) => {
  const subject = user.customSubject || user.subject;
  const learningStyle = user.customLearningStyle || user.learningStyle;

  const prompt = `You are a personalized AI tutor.
  
Student Profile:
- Name: ${user.name}
- Level: ${user.level}
- Subject: ${subject}
- Goal: ${user.goal}
- Learning Style: ${learningStyle}

Generate a Day ${day} lesson for ${user.name} that:
1. Is appropriate for their ${user.level} level
2. Covers ${subject} concepts relevant to Day ${day}
3. Is structured specifically for someone who learns best through: ${learningStyle}
4. Directly supports their goal: ${user.goal}

Structure your response using EXACTLY these section labels in this order:
TOPIC: (the specific topic name for Day ${day} - be precise, e.g. 'Python List Comprehensions' not just 'Python')
EXPLANATION: (teach the concept tailored to their learning style - clear, engaging, use analogies if helpful)
EXAMPLE: (a real-world conceptual scenario showing the concept in action - prose only, no code here)
EXAMPLE CODE: (a SHORT, fully working, well-commented code snippet that directly demonstrates the concept from EXPLANATION. Must be simpler than the assignment - it is a scaffold so the student can pattern-match. Must produce visible output when run.)
ASSIGNMENT: (a hands-on task that is a step up from EXAMPLE CODE in complexity, using the same concepts. Feels achievable because the student just saw a working example.)

Rules:
- EXAMPLE CODE must be genuinely simpler than the ASSIGNMENT. It teaches, not solves.
- Do not use ** around section label names.
- Keep tone encouraging and personalized for ${user.name}.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};

// Evaluate submitted code with user context
const evaluateCode = async (code, language, user) => {
  const subject = user.customSubject || user.subject;

  const prompt = `You are a senior engineer reviewing code from ${user.name}, 
a ${user.level} student learning ${subject}.
Their goal is: ${user.goal}

Evaluate the following ${language} code for correctness, efficiency, and style.
Provide specific improvements relevant to their learning journey.
Score it out of 10.

Structure your response in this format:
CORRECTNESS: (assessment)
EFFICIENCY: (assessment)
STYLE: (assessment)
SUGGESTIONS: (specific improvements relevant to ${user.name}'s goal)
SCORE: (x/10)
ENCOURAGEMENT: (a personalized encouraging message for ${user.name})

Code to evaluate:
${code}`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};

// Generate a personalized weekly challenge
const generateWeeklyChallenge = async (week, user) => {
  const subject = user.customSubject || user.subject;
  const learningStyle = user.customLearningStyle || user.learningStyle;

  const prompt = `You are a personalized AI tutor creating a weekly challenge.

Student Profile:
- Name: ${user.name}
- Level: ${user.level}
- Subject: ${subject}
- Goal: ${user.goal}
- Learning Style: ${learningStyle}

Generate a Week ${week} mini project challenge for ${user.name} that:
1. Is appropriate for their ${user.level} level
2. Directly relates to ${subject}
3. Matches their learning style: ${learningStyle}
4. Helps them progress toward: ${user.goal}

Structure your response in this format:
CHALLENGE TITLE: (title)
DESCRIPTION: (what ${user.name} needs to build)
REQUIREMENTS: (list of requirements)
HINTS: (helpful hints tailored to their level)
EXPECTED OUTPUT: (what the final result should look like)
REAL WORLD CONNECTION: (how this relates to ${user.goal})`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};

// Generate a personalized assignment for a given day
const generateAssignment = async (day, user) => {
  const subject = user.customSubject || user.subject
  const learningStyle = user.customLearningStyle || user.learningStyle
  const difficulty = user.difficulty || 'Medium'

  const prompt = `You are a personalized AI tutor creating an assignment.

Student Profile:
- Name: ${user.name}
- Level: ${user.level}
- Subject: ${subject}
- Goal: ${user.goal}
- Learning Style: ${learningStyle}
- Current Difficulty: ${difficulty}

Create a Day ${day} assignment for ${user.name} that:
1. Is appropriate for ${user.level} level at ${difficulty} difficulty
2. Relates directly to ${subject} and Day ${day} concepts
3. Matches their learning style: ${learningStyle}

IMPORTANT: Based on the subject and day, decide the BEST assignment type:
- Use "coding" for programming/data engineering tasks that need code written
- Use "written" for theory, explanation, or analysis questions
- Use "quiz" for concept checking with multiple choice questions
- Use "upload" for project submissions or diagram-based work

You MUST respond in this EXACT JSON format and nothing else:
{
  "type": "coding" | "written" | "quiz" | "upload",
  "title": "Assignment title",
  "difficulty": "${difficulty}",
  "instructions": "Clear instructions for what to do",
  "questions": [
    {
      "question": "Question text",
      "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
      "answer": "A"
    }
  ],
  "starterCode": "# starter code here (only for coding type)",
  "language": "python",
  "evaluationCriteria": "What makes a good answer"
}

CRITICAL JSON RULES:
- Return ONLY the raw JSON object. No markdown, no backticks, no explanation text before or after.
- All string values must be properly escaped. Use \n for newlines inside strings, never actual line breaks inside a JSON string value.
- "questions" array is ONLY needed for quiz type (3-5 questions)
- "options" and "answer" are ONLY for quiz questions
- "starterCode" and "language" are ONLY for coding type
- For written/upload type, omit "starterCode", "language", and "questions" fields entirely
- Keep difficulty in mind: ${difficulty} means ${
    difficulty === 'Easy'
      ? 'straightforward, well-guided, basic concepts'
      : difficulty === 'Medium'
      ? 'requires some thinking, moderate complexity'
      : 'challenging, open-ended, requires deep understanding'
  }`

  // Retry up to 3 times — Gemini occasionally returns malformed JSON
  for (let attempt = 1; attempt <= 3; attempt++) {
    const result = await model.generateContent(prompt)
    const text = result.response.text()

    try {
      // Strip markdown fences
      let clean = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim()

      // Extract just the JSON object if there's extra text around it
      const jsonMatch = clean.match(/\{[\s\S]*\}/)
      if (jsonMatch) clean = jsonMatch[0]

      return JSON.parse(clean)
    } catch (parseErr) {
      console.warn(`Assignment JSON parse failed (attempt ${attempt}/3):`, parseErr.message)
      if (attempt === 3) throw new Error(`Failed to parse assignment JSON after 3 attempts: ${parseErr.message}`)
    }
  }
}

module.exports = { generateLesson, evaluateCode, generateWeeklyChallenge, generateAssignment};