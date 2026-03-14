import { NavLink, useNavigate } from 'react-router-dom'

function Navbar() {
  const navigate = useNavigate()
  const userName = localStorage.getItem('userName')
  const userSubject = localStorage.getItem('userSubject')

  const handleLogout = () => {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="logo">StudyForge</span>
      </div>
      <ul className="nav-links">
        <li>
          <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Dashboard
          </NavLink>
        </li>
        <li>
          <NavLink to="/lesson" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Lesson
          </NavLink>
        </li>
        <li>
          <NavLink to="/assignment" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Assignment
          </NavLink>
        </li>
        <li>
          <NavLink to="/progress" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Progress
          </NavLink>
        </li>
        <li>
          <NavLink to="/weekly-challenge" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Weekly Challenge
          </NavLink>
        </li>
      </ul>

      {/* User info + logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {userName && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: 'var(--text-primary, #fff)', fontSize: '14px', fontWeight: '600' }}>
              {userName}
            </div>
            <div style={{ color: 'var(--text-secondary, #aaa)', fontSize: '12px' }}>
              {userSubject}
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid var(--border-color, #444)',
            color: 'var(--text-secondary, #aaa)',
            padding: '6px 12px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  )
}

export default Navbar