import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useLookups } from '../lib/useLookups.js'

export default function MatchCard({ match }) {
  const { tournamentById, divisionById, ageGroupById } = useLookups()
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const tournament = tournamentById[match.tournamentId]
  const division = divisionById[match.division]
  const age = tournament && ageGroupById[tournament.ageGroup]

  const meta = [division?.name, match.round, match.venue].filter(Boolean).join(' · ')

  return (
    <motion.div
      layout
      className="bg-white rounded-lg border border-ink/10 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2 bg-ink text-cream text-xs font-semibold tracking-wide">
        <span className="truncate">
          {tournament ? (
            <Link to={`/tournaments/${tournament.id}`} className="hover:text-gold-light">
              {age ? `${age.name.toUpperCase()} · ` : ''}{tournament.name.toUpperCase()}
            </Link>
          ) : (
            'MATCH'
          )}
        </span>
        {isLive && (
          <span className="flex items-center gap-1.5 text-gold-light shrink-0">
            <span className="live-dot w-2 h-2 rounded-full bg-red-500 inline-block" />
            LIVE · {match.minute}'
          </span>
        )}
        {isUpcoming && <span className="shrink-0">{match.kickoff}</span>}
        {match.status === 'finished' && <span className="shrink-0">FULL TIME</span>}
      </div>
      <div className="grid grid-cols-3 items-center px-5 py-5">
        <p className="font-semibold text-right pr-3 text-ink">{match.teamA}</p>
        <div className="flex items-center justify-center gap-2 font-display text-3xl">
          <span>{isUpcoming ? '–' : match.scoreA}</span>
          <span className="text-ink/30 text-xl">:</span>
          <span>{isUpcoming ? '–' : match.scoreB}</span>
        </div>
        <p className="font-semibold pl-3 text-ink">{match.teamB}</p>
      </div>
      {meta && <p className="text-center text-xs text-ink/50 pb-3 -mt-2">{meta}</p>}
    </motion.div>
  )
}
