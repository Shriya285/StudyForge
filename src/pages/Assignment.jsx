import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import ReactMarkdown from 'react-markdown'

const LANGUAGE_LABELS = { python: 'Python', cpp: 'C++', javascript: 'JavaScript' }

// ── Difficulty badge colors ───────────────────────────────────────────────────
const DIFFICULTY_COLORS = {
  Easy:   { bg: 'rgba(110, 231, 183, 0.15)', color: '#6ee7b7' },
  Medium: { bg: 'rgba(246, 158, 123, 0.15)', color: '#F69E7B' },
  Hard:   { bg: 'rgba(248, 113, 113, 0.15)', color: '#f87171' }
}

// ── Feedback renderer ─────────────────────────────────────────────────────────
function FeedbackCard({ feedback, score }) {
  return (
    <div className="card">
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '4px'
      }}>
        <h2 className="card-title">🤖 AI Feedback</h2>
        <span style={{
          backgroundColor: 'var(--color-accent)',
          color: '#fff',
          padding: '4px 14px',
          borderRadius: '20px',
          fontSize: '14px',
          fontWeight: '700'
        }}>
          {score}/10
        </span>
      </div>
      <div style={{
        backgroundColor: 'var(--color-bg)',
        borderRadius: '10px',
        padding: '20px 24px',
        border: '0.5px solid var(--color-border)',
        lineHeight: '1.8'
      }}>
        <ReactMarkdown
          components={{
            p: ({ children }) => (
              <p style={{
                fontFamily: "'Lora', Georgia, serif",
                fontSize: '15px',
                color: 'var(--color-text-secondary)',
                marginBottom: '12px',
                lineHeight: '1.85'
              }}>{children}</p>
            ),
            strong: ({ children }) => (
              <strong style={{ color: 'var(--color-text-primary)', fontWeight: '600' }}>
                {children}
              </strong>
            ),
            li: ({ children }) => (
              <li style={{
                fontFamily: "'Lora', Georgia, serif",
                fontSize: '14px',
                color: 'var(--color-text-secondary)',
                marginBottom: '6px',
                lineHeight: '1.8'
              }}>{children}</li>
            ),
            ul: ({ children }) => (
              <ul style={{ paddingLeft: '20px', marginBottom: '12px' }}>{children}</ul>
            ),
            code: ({ inline, children }) => inline ? (
              <code style={{
                backgroundColor: 'rgba(246,158,123,0.12)',
                color: '#F69E7B',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '13px',
                fontFamily: 'monospace'
              }}>{children}</code>
            ) : (
              <pre style={{
                backgroundColor: '#161b22',
                border: '1px solid #30363d',
                borderRadius: '8px',
                padding: '16px',
                overflowX: 'auto',
                margin: '12px 0'
              }}>
                <code style={{
                  color: '#e6edf3',
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  lineHeight: '1.7'
                }}>{children}</code>
              </pre>
            )
          }}
        >
          {feedback}
        </ReactMarkdown>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
function Assignment() {
  const { day: dayParam } = useParams()
  const navigate = useNavigate()
  const day = parseInt(dayParam) || 1
  const userId = localStorage.getItem('userId')

  // Assignment data
  const [assignment, setAssignment] = useState(null)
  const [difficulty, setDifficulty] = useState('Medium')
  const [loadingAssignment, setLoadingAssignment] = useState(true)
  const [assignmentError, setAssignmentError] = useState(null)

  // Submission state
  const [code, setCode] = useState('')
  const [writtenAnswer, setWrittenAnswer] = useState('')
  const [selectedOptions, setSelectedOptions] = useState({})
  const [uploadedFile, setUploadedFile] = useState(null)
  const [uploadedFileName, setUploadedFileName] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [score, setScore] = useState(null)
  const [pastSubmission, setPastSubmission] = useState(null)
  const [showResubmit, setShowResubmit] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Fetch assignment on mount
  useEffect(() => {
    const fetchAssignment = async () => {
      try {
        setLoadingAssignment(true)
        const res = await fetch(
          `http://localhost:8000/api/assignment/${day}?userId=${userId}`
        )
        const data = await res.json()
        if (data.success) {
          setAssignment(data.assignment)
          setDifficulty(data.difficulty || 'Medium')
          if (data.assignment.starterCode) setCode(data.assignment.starterCode)
          if (data.pastSubmission) {
            setPastSubmission(data.pastSubmission)
          }
        } else {
          setAssignmentError('Failed to load assignment')
        }
      } catch (err) {
        setAssignmentError('Could not connect to backend')
      } finally {
        setLoadingAssignment(false)
      }
    }
    fetchAssignment()
  }, [day, userId])

  // Handle file upload (appends to code for coding, stores for upload type)
  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (assignment?.type === 'coding') {
      const reader = new FileReader()
      reader.onload = (event) => {
        setCode(prev => prev + `\n\n# --- Uploaded from ${file.name} ---\n` + event.target.result)
        setUploadedFileName(file.name)
      }
      reader.readAsText(file)
    } else {
      setUploadedFile(file)
      setUploadedFileName(file.name)
    }
    e.target.value = ''
  }

  // Submit handler
  const handleSubmit = async () => {
    try {
      setLoading(true)
      setFeedback(null)
      setError(null)

      const type = assignment?.type

      if (type === 'coding') {
        // Use existing evaluate endpoint
        const res = await fetch('http://localhost:8000/api/assignment/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            language: LANGUAGE_LABELS[assignment.language] || 'Python',
            userId,
            day
          })
        })
        const data = await res.json()
        if (data.success) {
          setFeedback(data.feedback)
          setScore(data.score)
          setPastSubmission({ code, feedback: data.feedback, score: data.score, language: assignment.language })
          setShowResubmit(false)
        } else {
          setError(data.message || 'Evaluation failed')
        }

      } else if (type === 'quiz') {
        // Score quiz locally
        let correct = 0
        assignment.questions.forEach((q, i) => {
          if (selectedOptions[i] === q.answer) correct++
        })
        const quizScore = Math.round((correct / assignment.questions.length) * 10)
        const quizFeedback = `You answered ${correct} out of ${assignment.questions.length} questions correctly.\n\n**Score: ${quizScore}/10**\n\n${
          quizScore >= 8
            ? "Excellent work! You've clearly understood the core concepts."
            : quizScore >= 5
            ? "Good effort! Review the questions you missed and try again."
            : "Keep going! Review today's lesson and try again."
        }`
        setFeedback(quizFeedback)
        setScore(quizScore)
        setPastSubmission({ code: JSON.stringify(selectedOptions), feedback: quizFeedback, score: quizScore, language: 'quiz' })

        // Save to backend
        await fetch('http://localhost:8000/api/assignment/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId, day,
            answer: `Quiz answers: ${JSON.stringify(selectedOptions)}`,
            type: 'quiz',
            assignmentTitle: assignment.title
          })
        })

      } else if (type === 'written') {
        const res = await fetch('http://localhost:8000/api/assignment/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId, day,
            answer: writtenAnswer,
            type: 'written',
            assignmentTitle: assignment.title
          })
        })
        const data = await res.json()
        if (data.success) {
          setFeedback(data.feedback)
          setScore(data.score)
          setPastSubmission({ code: writtenAnswer, feedback: data.feedback, score: data.score, language: 'written' })
          setShowResubmit(false)
        } else {
          setError(data.message || 'Submission failed')
        }

      } else if (type === 'upload') {
        const res = await fetch('http://localhost:8000/api/assignment/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId, day,
            answer: `File uploaded: ${uploadedFileName || 'No file name'}`,
            type: 'upload',
            assignmentTitle: assignment.title
          })
        })
        const data = await res.json()
        if (data.success) {
          setFeedback(data.feedback)
          setScore(data.score)
          setPastSubmission({ code: uploadedFileName, feedback: data.feedback, score: data.score, language: 'upload' })
          setShowResubmit(false)
        } else {
          setError(data.message || 'Submission failed')
        }
      }

    } catch (err) {
      setError(`Connection error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // ── Loading / Error states ──────────────────────────────────────────────────
  if (loadingAssignment) return (
    <div className="page">
      <div className="page-header">
        <div className="breadcrumb">Day {day} · Assignment</div>
        <h1 className="page-title">Generating your assignment with AI...</h1>
        <p className="page-subtitle">This may take a few seconds ⏳</p>
      </div>
    </div>
  )

  if (assignmentError) return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <p className="page-subtitle">{assignmentError}</p>
      </div>
    </div>
  )

  const diffStyle = DIFFICULTY_COLORS[difficulty] || DIFFICULTY_COLORS.Medium
  const type = assignment?.type

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="page">

      {/* Header */}
      <div className="page-header">
        <div className="breadcrumb">Day {day} · Assignment</div>
        <h1 className="page-title">{assignment?.title || `Day ${day} Assignment`}</h1>
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
          {/* Difficulty badge */}
          <span style={{
            backgroundColor: diffStyle.bg,
            color: diffStyle.color,
            padding: '3px 12px',
            borderRadius: '99px',
            fontSize: '13px',
            fontWeight: '600'
          }}>
            {difficulty} Difficulty
          </span>
          {/* Type badge */}
          <span style={{
            backgroundColor: 'var(--color-accent-light)',
            color: 'var(--color-accent)',
            padding: '3px 12px',
            borderRadius: '99px',
            fontSize: '13px',
            fontWeight: '600'
          }}>
            {type === 'coding' ? '💻 Coding' :
             type === 'written' ? '✍️ Written' :
             type === 'quiz' ? '📝 Quiz' : '📎 Upload'}
          </span>
        </div>
      </div>

      {/* Instructions card */}
      <div className="card">
        <h2 className="card-title">📋 Instructions</h2>
        <div style={{
          backgroundColor: 'var(--color-bg)',
          borderRadius: '8px',
          padding: '16px 20px',
          border: '0.5px solid var(--color-border)'
        }}>
          <ReactMarkdown
            components={{
              p: ({ children }) => (
                <p style={{
                  fontFamily: "'Lora', Georgia, serif",
                  fontSize: '15px',
                  color: 'var(--color-text-secondary)',
                  lineHeight: '1.85',
                  marginBottom: '12px'
                }}>{children}</p>
              ),
              strong: ({ children }) => (
                <strong style={{ color: 'var(--color-text-primary)' }}>{children}</strong>
              ),
              li: ({ children }) => (
                <li style={{
                  fontFamily: "'Lora', Georgia, serif",
                  fontSize: '14.5px',
                  color: 'var(--color-text-secondary)',
                  lineHeight: '1.8',
                  marginBottom: '6px'
                }}>{children}</li>
              ),
              ul: ({ children }) => <ul style={{ paddingLeft: '20px', marginBottom: '12px' }}>{children}</ul>,
              ol: ({ children }) => <ol style={{ paddingLeft: '20px', marginBottom: '12px' }}>{children}</ol>,
              code: ({ inline, children }) => inline ? (
                <code style={{
                  backgroundColor: 'rgba(246,158,123,0.12)',
                  color: '#F69E7B',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontFamily: 'monospace'
                }}>{children}</code>
              ) : (
                <pre style={{
                  backgroundColor: '#161b22',
                  border: '1px solid #30363d',
                  borderRadius: '8px',
                  padding: '16px',
                  overflowX: 'auto',
                  margin: '12px 0'
                }}>
                  <code style={{ color: '#e6edf3', fontSize: '13px', fontFamily: 'monospace' }}>
                    {children}
                  </code>
                </pre>
              )
            }}
          >
            {assignment?.instructions}
          </ReactMarkdown>
        </div>
      </div>

      {/* ── Past submission view ── */}
      {pastSubmission && !showResubmit && !feedback && (
        <div className="card">
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h2 className="card-title">✅ Your Submission</h2>
            <span style={{
              backgroundColor: 'var(--color-accent)',
              color: '#fff',
              padding: '4px 14px',
              borderRadius: '20px',
              fontSize: '14px',
              fontWeight: '700'
            }}>
              {pastSubmission.score}/10
            </span>
          </div>

          {/* Show past code if coding type */}
          {(pastSubmission.language !== 'written' && pastSubmission.language !== 'quiz' && pastSubmission.language !== 'upload') && (
            <div style={{ borderRadius: '8px', overflow: 'hidden' }}>
              <Editor
                height="220px"
                language={pastSubmission.language || 'python'}
                value={pastSubmission.code}
                theme="vs-dark"
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, lineNumbers: 'on' }}
              />
            </div>
          )}

          {/* Show past written answer */}
          {pastSubmission.language === 'written' && (
            <div style={{
              backgroundColor: 'var(--color-bg)',
              borderRadius: '8px',
              padding: '14px',
              border: '0.5px solid var(--color-border)',
              fontFamily: "'Lora', Georgia, serif",
              fontSize: '15px',
              color: 'var(--color-text-secondary)',
              lineHeight: '1.8'
            }}>
              {pastSubmission.code}
            </div>
          )}

          {/* Past feedback */}
          <div style={{
            backgroundColor: 'var(--color-bg)',
            borderRadius: '8px',
            padding: '16px 20px',
            border: '0.5px solid var(--color-border)',
            lineHeight: '1.8'
          }}>
            <ReactMarkdown>{pastSubmission.feedback}</ReactMarkdown>
          </div>

          <button
            className="btn btn-outline"
            onClick={() => setShowResubmit(true)}
            style={{ marginTop: '4px' }}
          >
            🔄 Resubmit
          </button>
        </div>
      )}

      {/* ── Answer area (no past submission or resubmitting) ── */}
      {(!pastSubmission || showResubmit) && !feedback && (
        <>
          {/* CODING type */}
          {type === 'coding' && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">💻 Your Solution</h2>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '13px',
                    color: 'var(--color-text-muted)',
                    backgroundColor: 'var(--color-bg)',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '0.5px solid var(--color-border)'
                  }}>
                    {LANGUAGE_LABELS[assignment.language] || 'Python'}
                  </span>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: 'var(--color-bg)',
                    color: 'var(--color-text-secondary)',
                    border: '0.5px solid var(--color-border-md)',
                    borderRadius: '6px',
                    padding: '4px 12px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}>
                    📁 Upload File
                    <input
                      type="file"
                      accept=".py,.js,.cpp,.txt"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              </div>

              {uploadedFileName && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  backgroundColor: 'rgba(110, 231, 183, 0.1)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#6ee7b7',
                  border: '0.5px solid rgba(110, 231, 183, 0.2)'
                }}>
                  ✅ Appended: <strong>{uploadedFileName}</strong>
                  <button
                    onClick={() => { setUploadedFileName(null); setCode(assignment.starterCode || '') }}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                  >
                    ✕ Clear
                  </button>
                </div>
              )}

              <div style={{ borderRadius: '8px', overflow: 'hidden' }}>
                <Editor
                  height="380px"
                  language={assignment.language || 'python'}
                  value={code}
                  onChange={(v) => setCode(v || '')}
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 4,
                    lineNumbers: 'on',
                    folding: true,
                    bracketPairColorization: { enabled: true }
                  }}
                />
              </div>
            </div>
          )}

          {/* WRITTEN type */}
          {type === 'written' && (
            <div className="card">
              <h2 className="card-title">✍️ Your Answer</h2>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Write a clear, detailed answer below. Explain your reasoning!
              </p>
              <textarea
                value={writtenAnswer}
                onChange={(e) => setWrittenAnswer(e.target.value)}
                placeholder="Write your answer here..."
                rows={12}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text-primary)',
                  border: '0.5px solid var(--color-border-md)',
                  borderRadius: '8px',
                  padding: '14px',
                  fontSize: '15px',
                  fontFamily: "'Lora', Georgia, serif",
                  lineHeight: '1.8',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
          )}

          {/* QUIZ type */}
          {type === 'quiz' && (
            <div className="card">
              <h2 className="card-title">📝 Quiz</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {assignment.questions?.map((q, i) => (
                  <div key={i} style={{
                    backgroundColor: 'var(--color-bg)',
                    borderRadius: '10px',
                    padding: '18px 20px',
                    border: '0.5px solid var(--color-border)'
                  }}>
                    <p style={{
                      fontFamily: "'Lora', Georgia, serif",
                      fontSize: '15px',
                      color: 'var(--color-text-primary)',
                      fontWeight: '500',
                      marginBottom: '14px',
                      lineHeight: '1.6'
                    }}>
                      {i + 1}. {q.question}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {q.options?.map((opt, j) => {
                        const letter = opt.charAt(0)
                        const selected = selectedOptions[i] === letter
                        return (
                          <button
                            key={j}
                            onClick={() => setSelectedOptions(prev => ({ ...prev, [i]: letter }))}
                            style={{
                              textAlign: 'left',
                              padding: '10px 16px',
                              borderRadius: '8px',
                              border: `1px solid ${selected ? 'var(--color-accent)' : 'var(--color-border)'}`,
                              backgroundColor: selected ? 'var(--color-accent-light)' : 'var(--color-surface)',
                              color: selected ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                              cursor: 'pointer',
                              fontSize: '14px',
                              fontFamily: "'Lora', Georgia, serif",
                              transition: 'all 0.15s'
                            }}
                          >
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* UPLOAD type */}
          {type === 'upload' && (
            <div className="card">
              <h2 className="card-title">📎 Upload Your Work</h2>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontFamily: "'Lora', Georgia, serif" }}>
                Upload your completed work as a PDF, image, or text file.
              </p>

              <label style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '40px 20px',
                backgroundColor: 'var(--color-bg)',
                border: `2px dashed ${uploadedFileName ? 'var(--color-accent)' : 'var(--color-border-md)'}`,
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'border-color 0.2s'
              }}>
                <span style={{ fontSize: '36px' }}>
                  {uploadedFileName ? '✅' : '📂'}
                </span>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
                  {uploadedFileName
                    ? `Uploaded: ${uploadedFileName}`
                    : 'Click to upload your file (PDF, PNG, JPG, TXT)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
              </label>

              {uploadedFileName && (
                <button
                  onClick={() => { setUploadedFile(null); setUploadedFileName(null) }}
                  className="btn btn-outline"
                  style={{ alignSelf: 'flex-start' }}
                >
                  ✕ Remove file
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="card">
              <p style={{ color: '#f87171', fontSize: '14px' }}>{error}</p>
            </div>
          )}

          {/* Submit buttons */}
          <div className="card-actions card-actions-standalone">
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={
                loading ||
                (type === 'coding' && !code.trim()) ||
                (type === 'written' && !writtenAnswer.trim()) ||
                (type === 'quiz' && Object.keys(selectedOptions).length < (assignment?.questions?.length || 0)) ||
                (type === 'upload' && !uploadedFileName)
              }
            >
              {loading ? 'Submitting...' : '✅ Submit Assignment'}
            </button>
            {showResubmit && (
              <button className="btn btn-outline" onClick={() => setShowResubmit(false)}>
                Cancel
              </button>
            )}
          </div>
        </>
      )}

      {/* Loading state */}
      {loading && (
        <div className="card">
          <h2 className="card-title">🤖 Evaluating your submission...</h2>
          <p className="text-secondary">Gemini is reviewing your work ⏳</p>
        </div>
      )}

      {/* New feedback */}
      {feedback && !loading && (
        <>
          <FeedbackCard feedback={feedback} score={score} />
          <div className="card-actions card-actions-standalone">
            <button className="btn btn-primary" onClick={() => navigate('/progress')}>
              Back to Progress
            </button>
            <button className="btn btn-outline" onClick={() => {
              setFeedback(null)
              setScore(null)
              setShowResubmit(true)
            }}>
              🔄 Try Again
            </button>
          </div>
        </>
      )}

    </div>
  )
}

export default Assignment