import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'

function LessonContent({ content }) {
  if (!content) return null

  const sectionLabels = ['TOPIC', 'EXPLANATION', 'EXAMPLE', 'EXAMPLE CODE', 'ASSIGNMENT']

  const sectionIcons = {
    'TOPIC': '📌',
    'EXPLANATION': '💡',
    'EXAMPLE': '🔍',
    'EXAMPLE CODE': '💻',
    'ASSIGNMENT': '✏️'
  }

  const sectionColors = {
    'TOPIC': '#F69E7B',
    'EXPLANATION': '#93c5fd',
    'EXAMPLE': '#c4b5fd',
    'EXAMPLE CODE': '#6ee7b7',
    'ASSIGNMENT': '#f9a8d4'
  }

  const regex = new RegExp(`(${sectionLabels.join('|')}):`, 'gi')
  const parts = content.split(regex)

  if (parts.length <= 1) {
    return <ReactMarkdown>{content}</ReactMarkdown>
  }

  const sections = []
  for (let i = 1; i < parts.length; i += 2) {
    const label = parts[i].toUpperCase()
    let body = parts[i + 1]?.trim() || ''

    // ✅ Fix: clean up leftover ** asterisks at start/end of sections
    body = body.replace(/^\*+\s*/, '').replace(/\s*\*+$/, '').trim()

    sections.push({ label, body })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {sections.map((section, index) => (
        <div key={index}>
          {/* Section header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '16px',
            paddingBottom: '10px',
            borderBottom: `2px solid ${sectionColors[section.label] || '#F69E7B'}33`
          }}>
            <span style={{ fontSize: '18px' }}>
              {sectionIcons[section.label] || '📖'}
            </span>
            <h3 style={{
              margin: 0,
              fontSize: '11px',
              fontWeight: '700',
              letterSpacing: '2px',
              textTransform: 'uppercase',
              color: sectionColors[section.label] || '#F69E7B',
              fontFamily: "'Nexa Pro', sans-serif"
            }}>
              {section.label}
            </h3>
          </div>

          {/* Section body */}
          <div className="lesson-content">
            <ReactMarkdown
              components={{
                code({ inline, children }) {
                  return inline ? (
                    <code style={{
                      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                      fontSize: '13px',
                      backgroundColor: 'rgba(246, 158, 123, 0.12)',
                      color: '#F69E7B',
                      padding: '2px 7px',
                      borderRadius: '4px',
                      border: '1px solid rgba(246, 158, 123, 0.25)'
                    }}>
                      {children}
                    </code>
                  ) : (
                    <pre style={{
                      backgroundColor: '#161b22',
                      border: '1px solid #30363d',
                      borderRadius: '10px',
                      padding: '20px 24px',
                      overflowX: 'auto',
                      margin: '16px 0'
                    }}>
                      <code style={{
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        fontSize: '13.5px',
                        color: '#e6edf3',
                        lineHeight: '1.7',
                        background: 'none'
                      }}>
                        {children}
                      </code>
                    </pre>
                  )
                },
                p({ children }) {
                  return (
                    <p style={{
                      fontFamily: "'Lora', Georgia, serif",
                      fontSize: '15.5px',
                      lineHeight: '1.95',
                      color: 'var(--color-text-secondary)',
                      marginBottom: '14px'
                    }}>
                      {children}
                    </p>
                  )
                },
                strong({ children }) {
                  return (
                    <strong style={{
                      color: 'var(--color-text-primary)',
                      fontWeight: '600'
                    }}>
                      {children}
                    </strong>
                  )
                },
                em({ children }) {
                  return (
                    <em style={{
                      color: 'var(--color-text-muted)',
                      fontStyle: 'italic'
                    }}>
                      {children}
                    </em>
                  )
                },
                li({ children }) {
                  return (
                    <li style={{
                      fontFamily: "'Lora', Georgia, serif",
                      fontSize: '15px',
                      lineHeight: '1.85',
                      color: 'var(--color-text-secondary)',
                      marginBottom: '8px'
                    }}>
                      {children}
                    </li>
                  )
                },
                ul({ children }) {
                  return (
                    <ul style={{
                      paddingLeft: '24px',
                      marginBottom: '16px',
                      marginTop: '8px'
                    }}>
                      {children}
                    </ul>
                  )
                },
                ol({ children }) {
                  return (
                    <ol style={{
                      paddingLeft: '24px',
                      marginBottom: '16px',
                      marginTop: '8px'
                    }}>
                      {children}
                    </ol>
                  )
                },
                blockquote({ children }) {
                  return (
                    <blockquote style={{
                      borderLeft: '3px solid var(--color-accent)',
                      margin: '16px 0',
                      padding: '12px 20px',
                      backgroundColor: 'var(--color-accent-light)',
                      borderRadius: '0 8px 8px 0',
                      fontStyle: 'italic',
                      color: 'var(--color-text-muted)'
                    }}>
                      {children}
                    </blockquote>
                  )
                }
              }}
            >
              {section.body}
            </ReactMarkdown>
          </div>
        </div>
      ))}
    </div>
  )
}

function Lesson() {
  const { day: dayParam } = useParams()
  const navigate = useNavigate()
  const [lesson, setLesson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Notes state
  const [noteContent, setNoteContent] = useState('')
  const [noteSaving, setNoteSaving] = useState(false)
  const [noteLastSaved, setNoteLastSaved] = useState(null)
  const autoSaveTimer = useRef(null)

  const userId = localStorage.getItem('userId')
  const day = parseInt(dayParam) || 1

  // Fetch lesson
  useEffect(() => {
    const fetchLesson = async () => {
      try {
        setLoading(true)
        setLesson(null)
        const response = await fetch(
          `http://localhost:8000/api/lesson/${day}?userId=${userId}`
        )
        const data = await response.json()
        if (data.success) {
          setLesson(data.lesson)
        } else {
          setError('Failed to load lesson')
        }
      } catch (err) {
        setError('Could not connect to backend')
      } finally {
        setLoading(false)
      }
    }
    fetchLesson()
  }, [day, userId])

  // Fetch existing note for this day
  useEffect(() => {
    const fetchNote = async () => {
      try {
        const response = await fetch(
          `http://localhost:8000/api/notes/${day}?userId=${userId}`
        )
        const data = await response.json()
        if (data.success) {
          setNoteContent(data.content || '')
        }
      } catch (err) {
        console.error('Could not load note')
      }
    }
    fetchNote()
  }, [day, userId])

  // Save note function
  const saveNote = async (content) => {
    try {
      setNoteSaving(true)
      const response = await fetch(`http://localhost:8000/api/notes/${day}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, content })
      })
      const data = await response.json()
      if (data.success) {
        setNoteLastSaved(new Date().toLocaleTimeString())
      }
    } catch (err) {
      console.error('Could not save note')
    } finally {
      setNoteSaving(false)
    }
  }

  // Auto-save after 1.5 seconds of no typing
  const handleNoteChange = (e) => {
    const value = e.target.value
    setNoteContent(value)
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(() => {
      saveNote(value)
    }, 1500)
  }

  // Manual save
  const handleManualSave = () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current)
    saveNote(noteContent)
  }

  if (loading) return (
    <div className="page">
      <div className="page-header">
        <div className="breadcrumb">Day {day} · Loading...</div>
        <h1 className="page-title">Generating your lesson with AI...</h1>
        <p className="page-subtitle">This may take a few seconds ⏳</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <p className="page-subtitle">{error}</p>
      </div>
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="breadcrumb">Day {day} · AI Generated</div>
        <h1 className="page-title">Day {day} Lesson</h1>
        <div className="lesson-meta">
          <span className="meta-tag">⏱ 45 min</span>
          <span className="meta-tag">📊 Beginner</span>
          <span className="meta-tag">🤖 AI Generated</span>
        </div>
      </div>

      {/* Lesson Content */}
      <div className="card">
        <h2 className="card-title">Today's Lesson</h2>
        <div style={{
          backgroundColor: 'var(--color-bg)',
          borderRadius: '10px',
          padding: '28px 32px',
          border: '0.5px solid var(--color-border)'
        }}>
          <LessonContent content={lesson} />
        </div>
      </div>

      {/* 📝 Notes Section */}
      <div className="card" style={{
        border: '1px solid var(--color-accent)',
        position: 'relative'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            📝 Day {day} Notes
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              fontSize: '12px',
              color: noteSaving
                ? 'var(--color-accent)'
                : noteLastSaved
                ? '#6ee7b7'
                : 'var(--color-text-muted)'
            }}>
              {noteSaving
                ? '💾 Saving...'
                : noteLastSaved
                ? `✓ Saved at ${noteLastSaved}`
                : 'Not saved yet'}
            </span>
            <button
              onClick={handleManualSave}
              disabled={noteSaving}
              style={{
                backgroundColor: 'var(--color-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '4px 12px',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Save
            </button>
          </div>
        </div>

        <p style={{
          color: 'var(--color-text-muted)',
          fontSize: '13px',
        }}>
          Jot down key points, observations, or anything you want to remember. Auto-saves as you type! 🖊️
        </p>

        <textarea
          value={noteContent}
          onChange={handleNoteChange}
          placeholder={`• Key concept I learned today...\n• Something I want to remember...\n• Questions I have...\n• How this connects to my goal...`}
          rows={8}
          className="notes-textarea"
          style={{
            width: '100%',
            backgroundColor: 'var(--color-bg)',
            color: 'var(--color-text-primary)',
            border: '0.5px solid var(--color-border-md)',
            borderRadius: '8px',
            padding: '12px',
            resize: 'vertical',
            boxSizing: 'border-box',
            outline: 'none'
          }}
        />
      </div>

      {/* Actions */}
      <div className="card-actions card-actions-standalone">
        <button
          className="btn btn-primary"
          onClick={() => navigate(`/assignment/${day}`)}
        >
          Go to Assignment →
        </button>
        <button
          className="btn btn-outline"
          onClick={() => navigate('/progress')}
        >
          Back to Progress
        </button>
      </div>
    </div>
  )
}

export default Lesson