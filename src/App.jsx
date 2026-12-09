import { Routes, Route, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import LiveTicker from './components/LiveTicker.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Teams from './pages/Teams.jsx'
import Players from './pages/Players.jsx'
import Tournaments from './pages/Tournaments.jsx'
import Tournament from './pages/Tournament.jsx'
import Leaderboards from './pages/Leaderboards.jsx'
import School from './pages/School.jsx'
import Matches from './pages/Matches.jsx'
import MatchCentre from './pages/MatchCentre.jsx'
import News from './pages/News.jsx'
import Admin from './pages/Admin.jsx'

export default function App() {
  const location = useLocation()
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <LiveTicker />
      <main className="flex-1">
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
          </Routes>
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}
