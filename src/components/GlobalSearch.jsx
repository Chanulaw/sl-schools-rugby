import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTeams, getPlayers, getMatches } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'

export default function GlobalSearch({ open, onClose }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const navigate = useNavigate()

  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const matches = useLiveData(getMatches)
  const { tournaments, divisionById, tournamentLabel, typeLabel } = useLookups()

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const q = query.trim().toLowerCase()
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))

  const schoolHits = q
    ? teams.filter((t) =>
        [t.name, t.city, t.ground, t.coach].some((v) => String(v || '').toLowerCase().includes(q)),
      ).slice(0, 5)
    : teams.slice(0, 4)

  const playerHits = q
    ? players.filter((p) => {
        const school = teamById[p.teamId]?.name || ''
        return [p.name, p.position, school].some((v) => String(v || '').toLowerCase().includes(q))
      }).slice(0, 5)
    : []

  const tournamentHits = q
    ? tournaments.filter((t) =>
        [t.name, t.season, typeLabel(t.type)].some((v) => String(v || '').toLowerCase().includes(q)),
      ).slice(0, 4)
    : tournaments.slice(0, 3)

  const matchHits = q
    ? matches.filter((m) =>
        [m.teamA, m.teamB, m.venue, m.round].some((v) => String(v || '').toLowerCase().includes(q)),
      ).slice(0, 5)
    : []

  const totalHits = schoolHits.length + playerHits.length + tournamentHits.length + matchHits.length

  function go(path) {
    onClose()
    navigate(path)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center px-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        className="bg-white w-full max-w-xl rounded-xl border border-ink/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-ink/10">
          <svg className="w-5 h-5 text-ink/50 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search schools, players, tournaments, or matches…"
            className="flex-1 bg-transparent border-none outline-none text-sm py-1"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-ink/50 border border-ink/15 rounded px-2 py-0.5 hover:text-ink"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-ink/10">
          {!q && (
            <p className="px-4 py-2 text-[11px] uppercase tracking-wider text-ink/50 font-semibold">
              Quick jump
            </p>
          )}

          {schoolHits.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-ink/50 font-semibold">Schools</p>
              {schoolHits.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(`/schools/${t.id}`)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gold/15 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold">{t.name}</span>
                  <span className="text-xs text-ink/50">
                    {divisionById[t.division]?.name || ''}{t.city ? ` · ${t.city}` : ''}
                  </span>
                </button>
              ))}
            </div>
          )}

          {playerHits.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-ink/50 font-semibold">Players</p>
              {playerHits.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(`/players?q=${encodeURIComponent(p.name)}`)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gold/15 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-xs text-ink/50">
                    {p.position} · {teamById[p.teamId]?.name || ''}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tournamentHits.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-ink/50 font-semibold">Tournaments</p>
              {tournamentHits.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(`/tournaments/${t.id}`)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gold/15 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold">{tournamentLabel(t)}</span>
                  <span className="text-xs text-ink/50">{typeLabel(t.type)}</span>
                </button>
              ))}
            </div>
          )}

          {matchHits.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-ink/50 font-semibold">Matches</p>
              {matchHits.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => go(`/matches?tournament=${m.tournamentId}`)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gold/15 flex items-center justify-between gap-2 text-sm"
                >
                  <span className="font-semibold truncate">
                    {m.teamA} vs {m.teamB}
                  </span>
                  <span className="text-xs text-ink/50 shrink-0">
                    {m.status === 'upcoming' ? (m.kickoff || 'Upcoming') : `${m.scoreA}–${m.scoreB}`}
                  </span>
                </button>
              ))}
            </div>
          )}

          {q && totalHits === 0 && (
            <p className="p-8 text-center text-sm text-ink/50">
              No results found for “{query}”.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
