import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useLookups } from '../lib/useLookups.js'
import { LivePulseDot } from './RugbyDecor.jsx'

function ScoreDigit({ value, highlight }) {
  return (
    <span className="inline-flex justify-center min-w-[2ch] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: -18, opacity: 0, scale: 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 18, opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className={highlight ? 'text-pitch' : ''}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export default function MatchCard({ match }) {
  const { tournamentById, divisionById, ageGroupById } = useLookups()
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const isFinished = match.status === 'finished'
  const tournament = tournamentById[match.tournamentId]
  const division = divisionById[match.division]
  const age = tournament && ageGroupById[tournament.ageGroup]

  const winA = isFinished && match.scoreA > match.scoreB
  const winB = isFinished && match.scoreB > match.scoreA
  const meta = [division?.name, match.round, match.venue].filter(Boolean).join(' · ')

  return (
    <motion.div
      layout
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className={`bg-white rounded-lg border overflow-hidden transition-shadow ${
        isLive ? 'border-gold/70 live-card-glow' : 'border-ink/10 hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2 bg-ink text-cream text-xs font-semibold tracking-wide">
        <span className="truncate">
          {tournament ? (
            <Link to={`/tournaments/${tournament.id}`} className="hover:text-gold-light transition-colors">
              {age ? `${age.name.toUpperCase()} · ` : ''}{tournament.name.toUpperCase()}
            </Link>
          ) : (
            'MATCH'
          )}
        </span>
        {isLive && (
          <span className="flex items-center gap-1.5 text-gold-light shrink-0">
            <LivePulseDot />
            LIVE · {match.minute}'
          </span>
        )}
        {isUpcoming && <span className="shrink-0 text-cream/80">{match.kickoff}</span>}
        {isFinished && <span className="shrink-0 text-cream/70">FULL TIME</span>}
      </div>
      <div className="grid grid-cols-3 items-center px-5 py-5">
        <p className={`text-right pr-3 transition-colors ${winA ? 'font-bold text-pitch' : 'font-semibold text-ink'}`}>
          {match.teamA}
        </p>
        <div className="flex items-center justify-center gap-2 font-display text-3xl">
          <ScoreDigit value={isUpcoming ? '–' : match.scoreA} highlight={winA} />
          <span className="text-ink/30 text-xl">:</span>
          <ScoreDigit value={isUpcoming ? '–' : match.scoreB} highlight={winB} />
        </div>
        <p className={`pl-3 transition-colors ${winB ? 'font-bold text-pitch' : 'font-semibold text-ink'}`}>
          {match.teamB}
        </p>
      </div>
      {meta && <p className="text-center text-xs text-ink/50 pb-3 -mt-2">{meta}</p>}
    </motion.div>
  )
}
