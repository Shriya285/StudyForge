import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SUBJECTS = [
  'Programming (Python, JS, C++)',
  'Data Engineering / Data Science',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'English / Literature',
  'Custom (specify below)'
]

const LEVELS = [
  'Middle School',
  '9th Grade',
  '10th Grade',
  '11th Grade',
  '12th Grade',
  'College',
  'Self-Taught',
  'Professional'
]

const LEARNING_STYLES = [
  { value: 'Project-based', label: '🔨 Project-based', desc: 'Build things to understand concepts' },
  { value: 'Step-by-step', label: '📖 Step-by-step', desc: 'Theory first, then examples' },
  { value: 'Visual', label: '🎨 Visual & Diagrams', desc: 'Charts, diagrams and workflows' },
  { value: 'Repetition', label: '🔁 Repetition & Drills', desc: 'Practice through repetition' },
  { value: 'Mixed', label: '⚡ Mixed', desc: 'A bit of everything' },
  { value: 'Custom', label: '✏️ Custom', desc: 'Describe your own style' }
]

function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    level: '',
    subject: '',
    customSubject: '',
    goal: '',
    learningStyle: '',
    customLearningStyle: ''
  })

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async () => {
    try {
      setLoading(true)
      setError(null)

      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        level: form.level,
        subject: form.subject === 'Custom (specify below)' ? form.customSubject : form.subject,
        customSubject: form.subject === 'Custom (specify below)' ? form.customSubject : '',
        goal: form.goal,
        learningStyle: form.learningStyle === 'Custom' ? form.customLearningStyle : form.learningStyle,
        customLearningStyle: form.learningStyle === 'Custom' ? form.customLearningStyle : ''
      }

      const response = await fetch('http://localhost:8000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (data.success) {
        // Save token and user info to localStorage
        localStorage.setItem('token', data.token)
        localStorage.setItem('userId', data.user._id)
        localStorage.setItem('userName', data.user.name)
        localStorage.setItem('userSubject', data.user.subject)
        navigate('/')
      } else {
        setError(data.message || 'Failed to create profile. Please try again.')
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const isStep1Valid = form.name.trim() && form.email.trim() && form.password.length >= 6 && form.level
  const isStep2Valid = form.subject && (form.subject !== 'Custom (specify below)' || form.customSubject.trim())
  const isStep3Valid = form.goal.trim()
  const isStep4Valid = form.learningStyle && (form.learningStyle !== 'Custom' || form.customLearningStyle.trim())

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      backgroundColor: 'var(--bg-primary, #0f0f1a)'
    }}>
      <div style={{ width: '100%', maxWidth: '560px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎓</div>
          <h1 style={{ color: 'var(--text-primary, #fff)', fontSize: '28px', marginBottom: '8px' }}>
            Welcome to AI Learning Coach
          </h1>
          <p style={{ color: 'var(--text-secondary, #aaa)', fontSize: '15px' }}>
            Let's personalize your learning journey
          </p>
        </div>

        {/* Progress Steps */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
          {[1, 2, 3, 4].map(s => (
            <div key={s} style={{
              width: '36px', height: '4px', borderRadius: '2px',
              backgroundColor: s <= step ? 'var(--accent, #f97316)' : 'var(--bg-tertiary, #2a2a3e)',
              transition: 'background-color 0.3s'
            }} />
          ))}
        </div>

        {/* Card */}
        <div className="card">

          {/* Step 1: Name, Email, Password & Level */}
          {step === 1 && (
            <div>
              <h2 className="card-title">👋 Create your account</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>Your Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Shriya"
                    value={form.name}
                    onChange={e => update('name', e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. shriya@email.com"
                    value={form.email}
                    onChange={e => update('email', e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Password (min 6 characters)</label>
                  <input
                    type="password"
                    placeholder="Create a password"
                    value={form.password}
                    onChange={e => update('password', e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Your Level</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {LEVELS.map(level => (
                      <button
                        key={level}
                        onClick={() => update('level', level)}
                        style={optionButtonStyle(form.level === level)}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Subject */}
          {step === 2 && (
            <div>
              <h2 className="card-title">📚 What do you want to learn?</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {SUBJECTS.map(subject => (
                  <button
                    key={subject}
                    onClick={() => update('subject', subject)}
                    style={optionButtonStyle(form.subject === subject)}
                  >
                    {subject}
                  </button>
                ))}
              </div>
              {form.subject === 'Custom (specify below)' && (
                <input
                  type="text"
                  placeholder="e.g. Spanish Language, Guitar, Economics..."
                  value={form.customSubject}
                  onChange={e => update('customSubject', e.target.value)}
                  style={{ ...inputStyle, marginTop: '12px' }}
                />
              )}
            </div>
          )}

          {/* Step 3: Goal */}
          {step === 3 && (
            <div>
              <h2 className="card-title">🎯 What's your goal?</h2>
              <p style={{ color: 'var(--text-secondary, #aaa)', fontSize: '14px', marginBottom: '16px' }}>
                Be specific — the more detail you give, the better your lessons will be tailored for you.
              </p>
              <textarea
                placeholder="e.g. I want to learn Python and Data Engineering to build data pipelines and work as a data engineer after college"
                value={form.goal}
                onChange={e => update('goal', e.target.value)}
                rows={5}
                style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
          )}

          {/* Step 4: Learning Style */}
          {step === 4 && (
            <div>
              <h2 className="card-title">🧠 How do you learn best?</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {LEARNING_STYLES.map(style => (
                  <button
                    key={style.value}
                    onClick={() => update('learningStyle', style.value)}
                    style={{
                      ...optionButtonStyle(form.learningStyle === style.value),
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '12px 16px'
                    }}
                  >
                    <span style={{ fontWeight: '600', fontSize: '14px' }}>{style.label}</span>
                    <span style={{ fontSize: '12px', opacity: 0.7, marginTop: '2px' }}>{style.desc}</span>
                  </button>
                ))}
              </div>
              {form.learningStyle === 'Custom' && (
                <input
                  type="text"
                  placeholder="Describe how you learn best..."
                  value={form.customLearningStyle}
                  onChange={e => update('customLearningStyle', e.target.value)}
                  style={{ ...inputStyle, marginTop: '12px' }}
                />
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <p style={{ color: '#ef4444', fontSize: '14px', marginTop: '12px' }}>{error}</p>
          )}

          {/* Navigation Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            {step > 1 ? (
              <button className="btn btn-outline" onClick={() => setStep(s => s - 1)}>
                ← Back
              </button>
            ) : <div />}

            {step < 4 ? (
              <button
                className="btn btn-primary"
                onClick={() => setStep(s => s + 1)}
                disabled={
                  (step === 1 && !isStep1Valid) ||
                  (step === 2 && !isStep2Valid) ||
                  (step === 3 && !isStep3Valid)
                }
              >
                Next →
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!isStep4Valid || loading}
              >
                {loading ? 'Setting up...' : '🚀 Start My Journey'}
              </button>
            )}
          </div>
        </div>

        {/* Already have account */}
        <p style={{ textAlign: 'center', marginTop: '20px', color: 'var(--text-secondary, #aaa)', fontSize: '14px' }}>
          Already have an account?{' '}
          <span
            onClick={() => navigate('/login')}
            style={{ color: 'var(--accent, #f97316)', cursor: 'pointer' }}
          >
            Log in here
          </span>
        </p>

      </div>
    </div>
  )
}

const labelStyle = {
  display: 'block',
  color: 'var(--text-secondary, #aaa)',
  marginBottom: '8px',
  fontSize: '14px'
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  backgroundColor: 'var(--bg-tertiary, #2a2a3e)',
  color: 'var(--text-primary, #fff)',
  border: '1px solid var(--border-color, #444)',
  borderRadius: '8px',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box'
}

const optionButtonStyle = (selected) => ({
  width: '100%',
  padding: '10px 14px',
  backgroundColor: selected ? 'var(--accent, #f97316)' : 'var(--bg-tertiary, #2a2a3e)',
  color: selected ? '#fff' : 'var(--text-secondary, #aaa)',
  border: `1px solid ${selected ? 'var(--accent, #f97316)' : 'var(--border-color, #444)'}`,
  borderRadius: '8px',
  fontSize: '14px',
  cursor: 'pointer',
  textAlign: 'left',
  transition: 'all 0.2s'
})

export default Onboarding