import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProgressBar from '../components/ProgressBar'

function Progress() {
  const navigate = useNavigate()
  const [progress, setProgress] = useState(null)
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const userId = localStorage.getItem('userId')
  const totalDays = 90
  const totalWeeks = 13

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const [progressRes, lessonsRes] = await Promise.all([
          fetch(`http://localhost:8000/api/progress?userId=${userId}`),
          fetch(`http://localhost:8000/api/lessons?userId=${userId}`)
        ])
        const progressData = await progressRes.json()
        const lessonsData = await lessonsRes.json()

        if (progressData.success) setProgress(progressData)

        if (lessonsData.success) {
          const rawLessons = lessonsData.lessons

          // For any lesson missing a topic, fetch its content and parse TOPIC:
          const enriched = await Promise.all(
            rawLessons.map(async (lesson) => {
              if (lesson.topic) return lesson
              try {
                const res = await fetch(`http://localhost:8000/api/lesson/${lesson.day}?userId=${userId}`)
                const data = await res.json()
                if (data.success && data.lesson) {
                  const match = data.lesson.match(/TOPIC:\s*([^\n]+)/i)
                  if (match) return { ...lesson, topic: match[1].replace(/\*+/g, '').trim() }
                }
              } catch (_) {}
              return lesson
            })
          )

          setLessons(enriched)
        }
      } catch (err) {
        console.error('Progress fetch error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProgress()
  }, [userId])

  if (loading) return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Loading progress...</h1>
      </div>
    </div>
  )

  const currentDay = progress?.currentDay || 1
  const completedLessons = progress?.completedLessons || 0
  const assignments = progress?.assignments || 0
  const percentDone = Math.round((currentDay / totalDays) * 100)

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Progress</h1>
        <p className="page-subtitle">Track your 90-day learning journey</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{currentDay}</span>
          <span className="stat-label">Day</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{completedLessons}</span>
          <span className="stat-label">Completed</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{assignments}</span>
          <span className="stat-label">Assignments</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{percentDone}%</span>
          <span className="stat-label">Done</span>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Overall Progress</h2>
        <ProgressBar value={currentDay} max={totalDays} label={`Program — Day ${currentDay} of ${totalDays}`} />
        <ProgressBar value={completedLessons} max={totalDays} label="Lessons Completed" />
        <ProgressBar value={Math.floor(currentDay / 7)} max={totalWeeks} label="Weekly Challenges" />
      </div>

      {/* Visited Lessons */}
      <div className="card">
        <h2 className="card-title">📚 Your Lessons</h2>
        {lessons.length === 0 ? (
          <p className="text-secondary">No lessons completed yet. Start your first lesson!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {lessons.map((lesson) => (
              <div
                key={lesson.day}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 16px',
                  backgroundColor: 'var(--color-bg)',
                  borderRadius: '10px',
                  border: '0.5px solid var(--color-border-md)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{
                    backgroundColor: 'var(--color-accent)',
                    color: '#fff',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '13px',
                    fontWeight: '700',
                    flexShrink: 0
                  }}>
                    {lesson.day}
                  </span>
                  <div>
                    <div style={{
                      color: 'var(--color-text-primary)',
                      fontSize: '14px',
                      fontWeight: '500',
                      marginBottom: '2px'
                    }}>
                      {lesson.topic || `Day ${lesson.day} Lesson`}
                    </div>
                    <div style={{
                      color: 'var(--color-text-muted)',
                      fontSize: '12px'
                    }}>
                      Day {lesson.day} · {new Date(lesson.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    className="btn btn-outline"
                    onClick={() => navigate(`/lesson/${lesson.day}`)}
                    style={{ fontSize: '13px', padding: '6px 12px' }}
                  >
                    View Lesson
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate(`/assignment/${lesson.day}`)}
                    style={{ fontSize: '13px', padding: '6px 12px' }}
                  >
                    Assignment
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={() => navigate(`/lesson/${currentDay}`)}
          style={{ marginTop: '8px', width: '100%' }}
        >
          Continue to Day {currentDay} →
        </button>
      </div>
    </div>
  )
}

export default Progress