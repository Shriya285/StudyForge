import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleLogin = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (data.success) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('userId', data.user._id)
        localStorage.setItem('userName', data.user.name)
        localStorage.setItem('userSubject', data.user.subject)
        navigate('/')
      } else {
        setError(data.message || 'Login failed')
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      backgroundColor: 'var(--bg-primary, #0f0f1a)'
    }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎓</div>
          <h1 style={{ color: 'var(--text-primary, #fff)', fontSize: '28px', marginBottom: '8px' }}>
            Welcome Back!
          </h1>
          <p style={{ color: 'var(--text-secondary, #aaa)', fontSize: '15px' }}>
            Log in to continue your learning journey
          </p>
        </div>

        {/* Card */}
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Email Address</label>
              <input
                type="email"
                placeholder="shriya@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <input
                type="password"
                placeholder="Your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                style={inputStyle}
              />
            </div>

            {error && (
              <p style={{ color: '#ef4444', fontSize: '14px' }}>{error}</p>
            )}

            <button
              className="btn btn-primary"
              onClick={handleLogin}
              disabled={!email || !password || loading}
              style={{ width: '100%', marginTop: '8px' }}
            >
              {loading ? 'Logging in...' : 'Log In →'}
            </button>
          </div>
        </div>

        {/* Register link */}
        <p style={{ textAlign: 'center', marginTop: '20px', color: 'var(--text-secondary, #aaa)', fontSize: '14px' }}>
          Don't have an account?{' '}
          <span
            onClick={() => navigate('/onboarding')}
            style={{ color: 'var(--accent, #f97316)', cursor: 'pointer' }}
          >
            Create one here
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

export default Login