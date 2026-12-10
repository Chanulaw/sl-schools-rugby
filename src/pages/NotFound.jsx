import { Link } from 'react-router-dom'
import { RugbyBall } from '../components/RugbyDecor.jsx'

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-5 py-24 text-center space-y-5">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-pitch text-gold-light mx-auto">
        <RugbyBall className="w-10 h-7" />
      </div>
      <p className="text-xs font-bold uppercase tracking-widest text-gold">404 · Out of touch</p>
      <h1 className="font-display text-5xl">PAGE NOT FOUND</h1>
      <p className="text-sm text-ink/60">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link to="/" className="bg-pitch text-cream text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-pitch-light">
          Back to Home
        </Link>
        <Link to="/matches" className="border border-ink/20 text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-ink/5">
          View Matches
        </Link>
        <Link to="/teams" className="border border-ink/20 text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-ink/5">
          Standings
        </Link>
      </div>
    </div>
  )
}
