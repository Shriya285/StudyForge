import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Lesson from './pages/Lesson'
import Assignment from './pages/Assignment'
import Progress from './pages/Progress'
import WeeklyChallenge from './pages/WeeklyChallenge'
import Onboarding from './pages/Onboarding'
import Login from './pages/Login'

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/login" element={<Login />} />

          <Route path="/*" element={
            <ProtectedRoute>
              <Navbar />
              <main className="main-content">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/lesson" element={<Lesson />} />
                  <Route path="/lesson/:day" element={<Lesson />} />        {/* ← new */}
                  <Route path="/assignment" element={<Assignment />} />
                  <Route path="/assignment/:day" element={<Assignment />} /> {/* ← new */}
                  <Route path="/progress" element={<Progress />} />
                  <Route path="/weekly-challenge" element={<WeeklyChallenge />} />
                </Routes>
              </main>
            </ProtectedRoute>
          } />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App