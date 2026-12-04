import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { simulateFailure } from '../api/mock'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [fail, setFail] = useState(simulateFailure.get())

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const link = ({ isActive }: { isActive: boolean }) =>
    `nav-link ${isActive ? 'active' : ''}`

  return (
    <nav className="navbar navbar-expand-sm navbar-dark bg-dark">
      <div className="container">
        <span className="navbar-brand">DMS</span>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#nav"
          aria-controls="nav"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="nav">
          <ul className="navbar-nav me-auto">
            <li className="nav-item"><NavLink to="/upload" className={link}>Upload</NavLink></li>
            <li className="nav-item"><NavLink to="/search" className={link}>Search</NavLink></li>
            <li className="nav-item"><NavLink to="/admin" className={link}>Admin</NavLink></li>
          </ul>
          <div className="form-check form-switch text-light me-3 mb-0">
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
            <label htmlFor="sim-fail" className="form-check-label small" title="Makes upload, delete and add-tag fail, to test optimistic rollback">
              Simulate failure
            </label>
          </div>
          <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}
