import { NavLink, useNavigate } from 'react-router-dom'
import { userStorage } from '../api/client'
import { useAuth } from '../hooks/useAuth'

const link = ({ isActive }: { isActive: boolean }) => `side-link ${isActive ? 'active' : ''}`

export default function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const user = userStorage.get()
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="app-sidebar" aria-label="Main navigation">
      <div className="side-brand">
        <i className="bi bi-folder2-open" aria-hidden="true" />
        <span><b>DMS</b> Admin</span>
      </div>

      <div className="side-user">
        <span className="side-avatar"><i className="bi bi-person-fill" aria-hidden="true" /></span>
        <span className="text-truncate">{user ?? 'User'}</span>
      </div>

      <nav>
        <div className="side-header">Documents</div>
        <NavLink to="/upload" className={link} onClick={onNavigate}>
          <i className="bi bi-cloud-arrow-up" aria-hidden="true" /> Upload
        </NavLink>
        <NavLink to="/search" className={link} onClick={onNavigate}>
          <i className="bi bi-search" aria-hidden="true" /> Search
        </NavLink>

        <div className="side-header">Administration</div>
        <NavLink to="/admin" className={link} onClick={onNavigate}>
          <i className="bi bi-people" aria-hidden="true" /> Users
        </NavLink>
      </nav>

      <div className="side-footer">
        <button type="button" className="side-link side-logout" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right" aria-hidden="true" /> Logout
        </button>
      </div>
    </aside>
  )
}
