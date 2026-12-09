import { Link } from 'react-router-dom'
import { getMatches } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { LivePulseDot } from './RugbyDecor.jsx'
import SchoolBadge from './SchoolBadge.jsx'

export default function LiveTicker() {
  const matches = useLiveData(getMatches)
  const { findTeamByName } = useLookups()
  const items = [
    ...matches.filter((m) => m.status === 'live'),
    ...matches.filter((m) => m.status === 'finished').slice(0, 6),
    ...matches.filter((m) => m.status === 'upcoming').slice(0, 4),
  ]

  if (items.length === 0) return null

  const renderStrip = (prefix) =>
    items.map((m) => {
      const schoolA = findTeamByName(m.teamA)
      const schoolB = findTeamByName(m.teamB)
      return (
        <Link
          key={`${prefix}-${m.id}`}
          to={`/matches/${m.id}`}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs text-cream/90 hover:text-gold-light transition-colors whitespace-nowrap"
        >
          {m.status === 'live' ? (
            <span className="inline-flex items-center gap-1.5 text-gold-light font-bold">
              <LivePulseDot />
              LIVE {m.minute}'
            </span>
          ) : m.status === 'finished' ? (
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-cream/70">
              FT
            </span>
          ) : (
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-gold/20 text-gold-light">
              NEXT
            </span>
          )}
          <SchoolBadge school={schoolA} name={m.teamA} size="xs" />
          <span className="font-semibold">{m.teamA}</span>
          <span className="font-display text-sm text-gold-light px-0.5">
            {m.status === 'upcoming' ? 'vs' : `${m.scoreA} – ${m.scoreB}`}
          </span>
          <SchoolBadge school={schoolB} name={m.teamB} size="xs" />
          <span className="font-semibold">{m.teamB}</span>
          <span className="text-cream/25 pl-3">◆</span>
        </Link>
      )
    })

  return (
    <div className="bg-pitch-dark border-b border-cream/10 overflow-hidden select-none">
      <div className="ticker-track">
        <div className="flex items-center">{renderStrip('a')}</div>
        <div className="flex items-center" aria-hidden="true">{renderStrip('b')}</div>
      </div>
    </div>
  )
}
