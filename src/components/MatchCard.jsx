import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useLookups } from '../lib/useLookups.js'
import { LivePulseDot } from './RugbyDecor.jsx'
import SchoolBadge from './SchoolBadge.jsx'

function ScoreTile({ value, isHero, isUpcoming, winner }) {
  const tileStyle = isHero
    ? 'bg-black/45 border border-gold/35 text-cream shadow-inner min-w-[2.9rem] h-14 px-2.5 text-4xl'
    : isUpcoming
      ? 'bg-ink/[0.06] border border-ink/10 text-ink/50 min-w-[2.2rem] h-11 px-2 text-2xl'
      : winner
        ? 'bg-pitch border border-gold/60 text-gold-light shadow-sm min-w-[2.5rem] h-11 px-2 text-3xl'
        : 'bg-pitch-dark border border-pitch/40 text-cream shadow-sm min-w-[2.5rem] h-11 px-2 text-3xl'

  return (
    <span className={`inline-flex items-center justify-center rounded-lg font-display leading-none overflow-hidden ${tileStyle}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: -18, opacity: 0, scale: 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 18, opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function TeamSide({ name, school, align, winner, isHero }) {
  const isRight = align === 'right'

  if (isHero) {
    const inner = (
      <div className="flex flex-col items-center text-center gap-2.5 min-w-0">
        <SchoolBadge
          school={school}
          name={name}
          size="lg"
          className="!w-14 !h-14 !text-lg border-2 border-cream/60 shadow-lg"
        />
        <span
          className={`text-sm sm:text-base leading-tight line-clamp-2 transition-colors ${
            winner ? 'font-bold text-gold-light' : 'font-semibold text-cream'
          } ${school ? 'group-hover:text-gold-light' : ''}`}
        >
          {name}
        </span>
      </div>
    )
    return school ? (
      <Link to={`/schools/${school.id}`} className="group min-w-0">
        {inner}
      </Link>
    ) : (
      inner
    )
  }

  const content = (
    <div className={`flex items-center gap-2.5 min-w-0 ${isRight ? 'flex-row-reverse text-right' : 'text-left'}`}>
      <SchoolBadge school={school} name={name} size="md" />
      <span
        className={`text-sm leading-tight truncate transition-colors ${
          winner ? 'font-bold text-pitch' : 'font-semibold text-ink'
        } ${school ? 'group-hover:text-pitch group-hover:underline' : ''}`}
      >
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

export default function MatchCard({ match, variant = 'default' }) {
  const { tournamentById, divisionById, ageGroupById, findTeamByName } = useLookups()
  const isHero = variant === 'hero'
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
  const progress = Math.min(100, Math.max(0, Math.round(((Number(match.minute) || 0) / 80) * 100)))

  return (
    <motion.div
      layout
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className={`rounded-xl border overflow-hidden transition-shadow ${
        isHero
          ? `bg-[#0B1E17]/90 backdrop-blur-md text-cream ${isLive ? 'border-gold/70 live-card-glow' : 'border-cream/20 shadow-2xl'}`
          : `bg-white text-ink ${isLive ? 'border-gold/75 live-card-glow' : 'border-ink/10 hover:shadow-md'}`
      }`}
    >
      {/* Dual school-colour broadcast accent bar */}
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(90deg, ${colorA} 0%, ${colorA} 48%, #C99A2E 50%, ${colorB} 52%, ${colorB} 100%)` }}
      />

      {/* Broadcast Header */}
      <div
        className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold tracking-wider ${
          isHero ? 'bg-black/35 border-b border-cream/10 text-cream' : 'bg-pitch-dark text-cream'
        }`}
      >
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
          <span className="inline-flex items-center gap-1.5 bg-red-600/20 border border-red-500/40 text-gold-light px-2 py-0.5 rounded-full shrink-0">
            <LivePulseDot />
            LIVE · {match.minute}'
          </span>
        )}
        {isUpcoming && <span className="shrink-0 text-cream/80">{match.kickoff || 'UPCOMING'}</span>}
        {isFinished && <span className="shrink-0 text-gold-light/90">FULL TIME</span>}
      </div>

      {/* Scoreboard Body */}
      <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 ${isHero ? 'px-5 py-7' : 'px-4 py-5'}`}>
        <TeamSide name={match.teamA} school={schoolA} align="right" winner={winA} isHero={isHero} />

        <Link
          to={`/matches/${match.id}`}
          aria-live={isLive ? 'polite' : undefined}
          className="flex items-center justify-center gap-1.5 shrink-0 group"
          title="Open Match Centre"
        >
          <ScoreTile value={isUpcoming ? '–' : match.scoreA} isHero={isHero} isUpcoming={isUpcoming} winner={winA} />
          <span className={`font-display text-xl ${isHero ? 'text-gold-light/70' : 'text-ink/35'}`}>:</span>
          <ScoreTile value={isUpcoming ? '–' : match.scoreB} isHero={isHero} isUpcoming={isUpcoming} winner={winB} />
        </Link>

        <TeamSide name={match.teamB} school={schoolB} align="left" winner={winB} isHero={isHero} />
      </div>

      {/* Live 80-minute progress bar */}
      {isLive && (
        <div className={`h-1 w-full ${isHero ? 'bg-white/10' : 'bg-ink/10'}`}>
          <div
            className="h-full bg-gradient-to-r from-gold to-gold-light transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Footer Metadata & CTA */}
      <div
        className={`flex items-center justify-between gap-2 px-4 py-2.5 text-xs border-t ${
          isHero
            ? 'bg-black/25 border-cream/10 text-cream/70'
            : 'bg-ink/[0.025] border-ink/10 text-ink/60'
        }`}
      >
        <span className="truncate">{meta || 'SL Schools Rugby'}</span>
        <Link
          to={`/matches/${match.id}`}
          className={`font-semibold shrink-0 transition-colors ${
            isHero
              ? 'bg-gold/15 border border-gold/40 text-gold-light hover:bg-gold hover:text-ink px-2.5 py-1 rounded-md'
              : 'text-pitch hover:underline'
          }`}
        >
          Match Centre →
        </Link>
      </div>
    </motion.div>
  )
}
