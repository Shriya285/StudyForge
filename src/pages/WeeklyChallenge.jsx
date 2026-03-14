import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

// ── Challenge Content Parser ──────────────────────────────────────────────────
function ChallengeContent({ content }) {
  if (!content) return null

  const sectionLabels = [
    'CHALLENGE TITLE',
    'DESCRIPTION',
    'REQUIREMENTS',
    'HINTS',
    'EXPECTED OUTPUT',
    'REAL WORLD CONNECTION'
  ]

  const sectionIcons = {
    'CHALLENGE TITLE':       '🏆',
    'DESCRIPTION':           '📋',
    'REQUIREMENTS':          '✅',
    'HINTS':                 '💡',
    'EXPECTED OUTPUT':       '🖥️',
    'REAL WORLD CONNECTION': '🌍'
  }

  const sectionColors = {
    'CHALLENGE TITLE':       '#F69E7B',
    'DESCRIPTION':           '#93c5fd',
    'REQUIREMENTS':          '#6ee7b7',
    'HINTS':                 '#fcd34d',
    'EXPECTED OUTPUT':       '#c4b5fd',
    'REAL WORLD CONNECTION': '#f9a8d4'
  }

  const regex = new RegExp(`(${sectionLabels.join('|')}):`, 'gi')
  const parts = content.split(regex)

  if (parts.length <= 1) {
    return (
      <div className="lesson-content">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    )
  }

  const sections = []
  for (let i = 1; i < parts.length; i += 2) {
    const label = parts[i].toUpperCase()
    let body = parts[i + 1]?.trim() || ''
    // Clean up leftover ** at start/end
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
                    <ul style={{ paddingLeft: '24px', marginBottom: '16px', marginTop: '8px' }}>
                      {children}
                    </ul>
                  )
                },
                ol({ children }) {
                  return (
                    <ol style={{ paddingLeft: '24px', marginBottom: '16px', marginTop: '8px' }}>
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

// ── Main Component ─────────────────────────────────────────────────────────────
function WeeklyChallenge() {
  const [challenge, setChallenge] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const week = 1
  const userId = localStorage.getItem('userId')

  useEffect(() => {
    const fetchChallenge = async () => {
      try {
        setLoading(true)
        const response = await fetch(
          `http://localhost:8000/api/challenge/${week}?userId=${userId}`
        )
        const data = await response.json()

        if (data.success) {
          setChallenge(data.challenge)
        } else {
          setError('Failed to load challenge')
        }
      } catch (err) {
        setError('Could not connect to backend')
      } finally {
        setLoading(false)
      }
    }

    fetchChallenge()
  }, [week])

  if (loading) return (
    <div className="page">
      <div className="page-header">
        <div className="breadcrumb">Week {week} · Days 1–7</div>
        <h1 className="page-title">Generating your challenge with AI...</h1>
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
        <div className="breadcrumb">Week {week} · Days 1–7</div>
        <h1 className="page-title">Week {week} Challenge</h1>
        <p className="page-subtitle">Your AI-generated mini project</p>
      </div>

      {/* Hero banner */}
      <div className="card challenge-hero">
        <div className="challenge-badge">Week {week} Challenge</div>
        <p className="text-body">
          Complete this project to apply everything you've learned this week.
        </p>
      </div>

      {/* Challenge content */}
      <div className="card">
        <h2 className="card-title">🤖 AI Generated Challenge</h2>
        <div style={{
          backgroundColor: 'var(--color-bg)',
          borderRadius: '10px',
          padding: '28px 32px',
          border: '0.5px solid var(--color-border)'
        }}>
          <ChallengeContent content={challenge} />
        </div>
      </div>

      <div className="card-actions card-actions-standalone">
        <button className="btn btn-primary">Start Challenge</button>
        <button className="btn btn-outline">View Example Output</button>
      </div>
    </div>
  )
}

export default WeeklyChallenge