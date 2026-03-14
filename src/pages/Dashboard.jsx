import ProgressBar from '../components/ProgressBar'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

function Dashboard() {
  const navigate = useNavigate()
  const [currentDay, setCurrentDay] = useState(1)
  const [completedLessons, setCompletedLessons] = useState(0)
  const [todayTopic, setTodayTopic] = useState(null)
  const totalDays = 90

  const userName = localStorage.getItem('userName') || 'Learner'
  const userSubject = localStorage.getItem('userSubject') || 'your subject'

  useEffect(() => {
    const fetchData = async () => {
      const userId = localStorage.getItem('userId')
      try {
        // Step 1: fetch progress + lessons list in parallel
        const [progressRes, lessonsRes] = await Promise.all([
          fetch(`http://localhost:8000/api/progress?userId=${userId}`),
          fetch(`http://localhost:8000/api/lessons?userId=${userId}`)
        ])
        const progressData = await progressRes.json()
        const lessonsData = await lessonsRes.json()

        if (!progressData.success) return

        const day = progressData.currentDay
        setCurrentDay(day)
        setCompletedLessons(progressData.completedLessons)

        // Step 2: check if the lesson was already visited — topic is stored there
        if (lessonsData.success) {
          const visited = lessonsData.lessons.find(l => l.day === day)
          if (visited?.topic) {
            setTodayTopic(visited.topic)
            return
          }
        }

        // Step 3: lesson not visited yet — fetch raw content and parse TOPIC: line
        const lessonRes = await fetch(`http://localhost:8000/api/lesson/${day}?userId=${userId}`)
        const lessonData = await lessonRes.json()
        if (lessonData.success && lessonData.lesson) {
          const topicMatch = lessonData.lesson.match(/TOPIC:\s*([^\n]+)/i)
          if (topicMatch) {
            setTodayTopic(topicMatch[1].replace(/\*+/g, '').trim())
          }
        }
      } catch (err) {
        console.error('Dashboard fetch error:', err)
      }
    }
    fetchData()
  }, [])

  const percentDone = Math.round((currentDay / totalDays) * 100)
  const currentWeek = Math.ceil(currentDay / 7)

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Welcome back, {userName}</h1>
        <p className="page-subtitle">Your personalized 90-day {userSubject} journey</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{currentDay}</span>
          <span className="stat-label">Current Day</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{totalDays - currentDay}</span>
          <span className="stat-label">Days Remaining</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{completedLessons}</span>
          <span className="stat-label">Lessons Done</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{percentDone}%</span>
          <span className="stat-label">Overall Progress</span>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Overall Progress</h2>
          <span className="badge badge-info">Day {currentDay} / {totalDays}</span>
        </div>
        <ProgressBar value={currentDay} max={totalDays} label="Program Completion" />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Today's Lesson</h2>
          <span className="badge badge-success">Day {currentDay}</span>
        </div>
        <div className="lesson-preview">
          <div className="lesson-preview-icon">📘</div>
          <div className="lesson-preview-info">
            <h3 className="lesson-preview-title">
              {todayTopic || `Day ${currentDay} — AI Generated Lesson`}
            </h3>
            <div className="lesson-meta">
              <span className="meta-tag">📂 {userSubject}</span>
              <span className="meta-tag">⏱ 45 min</span>
              <span className="meta-tag">🤖 AI Generated</span>
            </div>
          </div>
        </div>
        <div className="card-actions">
          <button
            className="btn btn-primary"
            onClick={() => navigate(`/lesson/${currentDay}`)}
          >
            Start Lesson →
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => navigate(`/assignment/${currentDay}`)}
          >
            View Assignment
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Weekly Challenge</h2>
          <span className="badge badge-warning">Week {currentWeek}</span>
        </div>
        <p className="text-secondary">
          Complete this week's project to apply everything you've learned in days {(currentWeek - 1) * 7 + 1}–{currentWeek * 7}.
        </p>
        <div className="card-actions">
          <button
            className="btn btn-outline"
            onClick={() => navigate('/weekly-challenge')}
          >
            View Challenge →
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Progress</h2>
        </div>
        <div className="card-actions">
          <button
            className="btn btn-outline"
            onClick={() => navigate('/progress')}
          >
            View Full Progress →
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dashboard