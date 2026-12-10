import { lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import LiveTicker from './components/LiveTicker.jsx'
import Footer from './components/Footer.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { PageSkeleton } from './components/LoadingSkeleton.jsx'
import Home from './pages/Home.jsx'

// Code-split secondary & admin routes so public visitors load a much smaller initial bundle
const Teams = lazy(() => import('./pages/Teams.jsx'))
const Players = lazy(() => import('./pages/Players.jsx'))
const Tournaments = lazy(() => import('./pages/Tournaments.jsx'))
const Tournament = lazy(() => import('./pages/Tournament.jsx'))
const Leaderboards = lazy(() => import('./pages/Leaderboards.jsx'))
const School = lazy(() => import('./pages/School.jsx'))
const Matches = lazy(() => import('./pages/Matches.jsx'))
const MatchCentre = lazy(() => import('./pages/MatchCentre.jsx'))
const News = lazy(() => import('./pages/News.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

export default function App() {
  const location = useLocation()
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-gold focus:text-ink focus:px-4 focus:py-2 focus:rounded focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Navbar />
      <LiveTicker />
      <main id="main-content" className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/teams" element={<Teams />} />
                <Route path="/players" element={<Players />} />
                <Route path="/tournaments" element={<Tournaments />} />
                <Route path="/tournaments/:id" element={<Tournament />} />
                <Route path="/leaderboards" element={<Leaderboards />} />
                <Route path="/schools/:id" element={<School />} />
                <Route path="/matches" element={<Matches />} />
                <Route path="/matches/:id" element={<MatchCentre />} />
                <Route path="/news" element={<News />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </motion.div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}
