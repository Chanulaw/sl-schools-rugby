import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useLookups } from '../lib/useLookups.js'
import { LivePulseDot } from './RugbyDecor.jsx'
import SchoolBadge from './SchoolBadge.jsx'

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

function TeamSide({ name, school, align, winner }) {
  const isRight = align === 'right'
  const content = (
    <div className={`flex items-center gap-2.5 min-w-0 ${isRight ? 'flex-row-reverse text-right' : 'text-left'}`}>
      <SchoolBadge school={school} name={name} size="md" />
      <span className={`text-sm leading-tight truncate transition-colors ${winner ? 'font-bold text-pitch' : 'font-semibold text-ink'} ${school ? 'group-hover:text-pitch group-hover:underline' : ''}`}>
        {name}
      </span>
    </div>
  )
  return school ? (
    <Link to={`/schools/${school.id}`} className="group min-w-0">
      {content}
    </Link>
  ) : (
    content
  )
}

export default function MatchCard({ match }) {
  const { tournamentById, divisionById, ageGroupById, findTeamByName } = useLookups()
  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const isFinished = match.status === 'finished'
  const tournament = tournamentById[match.tournamentId]
  const division = divisionById[match.division]
  const age = tournament && ageGroupById[tournament.ageGroup]

  const schoolA = findTeamByName(match.teamA)
  const schoolB = findTeamByName(match.teamB)
  const colorA = schoolA?.color || '#173A2E'
  const colorB = schoolB?.color || '#173A2E'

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
      {/* Dual school-colour accent strip */}
      <div
        className="h-1 w-full"
        style={{ background: `linear-gradient(90deg, ${colorA} 0%, ${colorA} 48%, ${colorB} 52%, ${colorB} 100%)` }}
      />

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

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-5">
        <TeamSide name={match.teamA} school={schoolA} align="right" winner={winA} />
        <Link
          to={`/matches/${match.id}`}
          aria-live={isLive ? 'polite' : undefined}
          className="flex items-center justify-center gap-1.5 font-display text-3xl shrink-0 hover:text-pitch transition-colors"
          title="Open Match Centre"
        >
          <ScoreDigit value={isUpcoming ? '–' : match.scoreA} highlight={winA} />
          <span className="text-ink/30 text-xl">:</span>
          <ScoreDigit value={isUpcoming ? '–' : match.scoreB} highlight={winB} />
        </Link>
        <TeamSide name={match.teamB} school={schoolB} align="left" winner={winB} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-3 -mt-1 text-xs text-ink/50">
        <span className="truncate">{meta}</span>
        <Link to={`/matches/${match.id}`} className="font-semibold text-pitch hover:underline shrink-0">
          Match Centre →
        </Link>
      </div>
    </motion.div>
  )
}
