import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Brand from './Brand.jsx'
import { useApp } from '../context/useApp.js'

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useApp()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="site-header">
      <div className="container header-content">
        <Brand />
        <nav className={`main-nav${menuOpen ? ' nav-open' : ''}`} aria-label="Main navigation">
          <a href="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="/#our-impact" onClick={() => setMenuOpen(false)}>Our impact</a>
          <a href="/#partners" onClick={() => setMenuOpen(false)}>For partners</a>
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <Link className="login-link" onClick={() => setMenuOpen(false)} to={`/dashboard/${user.role}`}>Workspace</Link>
              <button className="header-logout" onClick={handleLogout} type="button"><LogOut size={15} /> Log out</button>
            </>
          ) : (
            <>
              <Link className="login-link" to="/login">Log in</Link>
              <Link className="button button-small button-green" to="/register">
                Get started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
          <button
            className="mobile-nav-button"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}

export default SiteHeader
