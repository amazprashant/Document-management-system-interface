import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { simulateFailure } from '../api/mock'
import { useAuth } from '../hooks/useAuth'

export default function Navbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [fail, setFail] = useState(simulateFailure.get())

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <nav className="app-navbar">
      <button className="nav-icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <i className="bi bi-list fs-4" aria-hidden="true" />
      </button>

      <div className="ms-auto d-flex align-items-center gap-3">
        <div className="form-check form-switch m-0">
          <input
            id="sim-fail"
            type="checkbox"
            role="switch"
            className="form-check-input"
            checked={fail}
            onChange={(e) => {
              simulateFailure.set(e.target.checked)
              setFail(e.target.checked)
            }}
          />
          <label
            htmlFor="sim-fail"
            className="form-check-label small text-secondary"
            title="Makes upload, delete and add-tag fail, to test optimistic rollback"
          >
            <span className="d-none d-sm-inline">Simulate failure</span>
            <i className="bi bi-bug d-sm-none" aria-label="Simulate failure" />
          </label>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right me-1" aria-hidden="true" />
          <span className="d-none d-sm-inline">Logout</span>
        </button>
      </div>
    </nav>
  )
}
