import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useIsAdmin } from '../lib/auth.js'
import { useTheme } from '../lib/prefs.js'
import GlobalSearch from './GlobalSearch.jsx'
import { RugbyBall } from './RugbyDecor.jsx'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/tournaments', label: 'Tournaments' },
  { to: '/teams', label: 'Standings' },
  { to: '/players', label: 'Players' },
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/matches', label: 'Matches' },
  { to: '/news', label: 'News' },
]

export default function Navbar() {
  const admin = useIsAdmin()
  const { isDark, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()

  // Close mobile menu whenever the route changes
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  // Ctrl+K / Cmd+K opens global search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <header className="bg-pitch text-cream sticky top-0 z-40 shadow-lg shadow-black/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-5 flex items-center justify-between h-16 gap-3">
          <NavLink to="/" className="group flex items-center gap-2.5 font-display text-xl sm:text-2xl tracking-wide shrink-0">
            <motion.span
              whileHover={{ rotate: 360, scale: 1.12 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="text-gold-light inline-flex"
            >
              <RugbyBall className="w-7 h-5" />
            </motion.span>
            <span>SL SCHOOLS RUGBY</span>
          </NavLink>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `px-3 py-2 rounded text-sm font-semibold tracking-wide transition-colors ${
                    isActive ? 'bg-gold text-ink' : 'hover:bg-pitch-light'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            {admin && (
              <NavLink
                to="/admin"
                className="ml-1 px-3 py-2 rounded text-sm font-semibold border border-gold/60 text-gold hover:bg-gold hover:text-ink transition-colors"
              >
                Admin
              </NavLink>
            )}
          </nav>

          {/* Action buttons (Search, Dark Mode, Mobile Menu) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search (Ctrl+K)"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded border border-cream/20 hover:bg-pitch-light text-sm transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
              <span className="hidden xl:inline text-xs text-cream/70">Ctrl K</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="p-2 rounded border border-cream/20 hover:bg-pitch-light transition-colors"
            >
              {isDark ? (
                <svg className="w-4 h-4 text-gold-light" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-10h-1M4.34 12h-1m15.07 6.07l-.7-.7M6.34 6.34l-.7-.7m12.73 0l-.7.7M6.34 17.66l-.7.7M12 7a5 5 0 100 10 5 5 0 000-10z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              className="lg:hidden p-2 rounded border border-cream/20 hover:bg-pitch-light transition-colors"
            >
              {menuOpen ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile navigation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="lg:hidden overflow-hidden border-t border-cream/10 bg-pitch-dark px-4 py-3 space-y-1"
            >
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 rounded text-sm font-semibold tracking-wide transition-colors ${
                      isActive ? 'bg-gold text-ink' : 'hover:bg-pitch-light'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              {admin && (
                <NavLink
                  to="/admin"
                  className="block px-3 py-2.5 rounded text-sm font-semibold border border-gold/60 text-gold hover:bg-gold hover:text-ink transition-colors"
                >
                  Admin
                </NavLink>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
