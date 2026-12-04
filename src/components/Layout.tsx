import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

const TITLES: Record<string, string> = {
  '/upload': 'Upload Document',
  '/search': 'Search Documents',
  '/admin': 'User Management',
}

const YEAR = new Date().getFullYear()
const isDesktop = () => window.matchMedia('(min-width: 992px)').matches

export default function Layout() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(isDesktop)
  const title = TITLES[pathname] ?? 'Dashboard'

  // On small screens the sidebar is an overlay: close it after picking a link.
  const closeOnMobile = () => {
    if (!isDesktop()) setOpen(false)
  }

  return (
    <div className={`app-shell ${open ? 'sidebar-open' : ''}`}>
      <Sidebar onNavigate={closeOnMobile} />
      <div className="app-backdrop" onClick={() => setOpen(false)} />
      <div className="app-wrapper">
        <Navbar onToggleSidebar={() => setOpen((o) => !o)} />
        <header className="content-header">
          <div className="container-fluid d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h1 className="content-title">{title}</h1>
            <nav aria-label="breadcrumb">
              <ol className="breadcrumb m-0">
                <li className="breadcrumb-item"><Link to="/">Home</Link></li>
                <li className="breadcrumb-item active" aria-current="page">{title}</li>
              </ol>
            </nav>
          </div>
        </header>
        <main className="container-fluid pb-4">
          <Outlet />
        </main>
        <footer className="app-footer">
          <strong>Document Management System</strong>
          <span className="d-none d-sm-inline"> · {YEAR}</span>
        </footer>
      </div>
    </div>
  )
}
