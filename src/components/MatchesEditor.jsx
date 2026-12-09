import { useState } from 'react'
import { getMatches, saveMatches, getTeams, ROUNDS } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { TournamentPicker } from './StandingsEditor.jsx'

const STATUS_STYLE = {
  live: 'border-red-400 bg-red-50/40',
  upcoming: 'border-ink/10',
  finished: 'border-ink/10 bg-ink/[0.02]',
}

function Score({ value, onChange }) {
  return (
    <div className="flex items-center gap-1.5 justify-center">
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} className="px-2 border rounded">-</button>
      <span className="font-display text-xl w-8 text-center">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} className="px-2 border rounded">+</button>
    </div>
  )
}

function SchoolSelect({ value, onChange, divisionId, divisions, teams, divisionLabel, label }) {
  // Unique school names so duplicates across divisions don't repeat in the dropdown
  const inDivision = divisionId ? teams.filter((t) => t.division === divisionId) : []
  const inDivNames = new Set(inDivision.map((t) => t.name))
  const allNames = new Set(teams.map((t) => t.name))

  // Group remaining divisions
  const otherGroups = divisions
    .filter((d) => d.id !== divisionId)
    .map((d) => ({
      id: d.id,
      label: divisionLabel(d),
      schools: teams.filter((t) => t.division === d.id && !inDivNames.has(t.name)),
    }))
    .filter((g) => g.schools.length > 0)

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="border rounded px-2 py-1 w-full bg-white"
    >
      <option value="">— Select {label} —</option>
      {value && !allNames.has(value) && (
        <option value={value}>{value} (unlisted)</option>
      )}
      {inDivision.length > 0 && (
        <optgroup label="This division">
          {inDivision.map((t) => (
            <option key={t.id} value={t.name}>{t.name}</option>
          ))}
        </optgroup>
      )}
      {otherGroups.map((g) => (
        <optgroup key={g.id} label={g.label}>
          {g.schools.map((t) => (
            <option key={t.id} value={t.name}>{t.name}</option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export default function MatchesEditor() {
  const matches = useLiveData(getMatches)
  const teams = useLiveData(getTeams)
  const { tournaments, divisions, tournamentById, tournamentLabel, divisionLabel } = useLookups()
  const [filter, setFilter] = useState('')

  function update(id, patch) {
    saveMatches(matches.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }
  function addMatch() {
    const tournamentId = filter || tournaments[0]?.id
    if (!tournamentId) return window.alert('Create a tournament first.')
    const division = divisions.find((d) => d.tournamentId === tournamentId)?.id || ''
    const pool = (division ? teams.filter((t) => t.division === division) : teams)
    const fallbackPool = pool.length >= 2 ? pool : teams
    const teamA = fallbackPool[0]?.name || ''
    const teamB = fallbackPool[1]?.name || ''
    saveMatches([
      { id: 'm' + Date.now(), tournamentId, division, round: '', teamA, teamB,
        scoreA: 0, scoreB: 0, status: 'upcoming', minute: 0, venue: 'TBC', kickoff: '' },
      ...matches,
    ])
  }
  function removeMatch(m) {
    if (window.confirm(`Delete ${m.teamA || 'Team A'} vs ${m.teamB || 'Team B'}?`)) {
      saveMatches(matches.filter((x) => x.id !== m.id))
    }
  }

  const visible = matches.filter((m) => !filter || m.tournamentId === filter)
  const input = 'border rounded px-2 py-1 w-full bg-white'

  return (
    <section className="mb-14">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <h2 className="font-display text-2xl">MATCHES &amp; LIVE SCORES</h2>
        <div className="flex gap-2">
          <TournamentPicker value={filter} onChange={setFilter} includeAll />
          <button onClick={addMatch} className="text-sm font-semibold bg-gold text-ink px-3 py-1.5 rounded shrink-0">
            + Add match
          </button>
        </div>
      </div>

      <datalist id="round-options">
        {ROUNDS.map((r) => <option key={r} value={r} />)}
      </datalist>

      <div className="space-y-4">
        {visible.map((m) => {
          const tDivisions = divisions.filter((d) => d.tournamentId === m.tournamentId)
          const sameTeam = m.teamA && m.teamB && m.teamA === m.teamB
          return (
            <div key={m.id} className={`border rounded-lg p-4 space-y-3 text-sm ${STATUS_STYLE[m.status]}`}>
              {/* Competition details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <label>
                  <span className="block text-xs text-ink/60 mb-1">Tournament</span>
                  <select
                    value={m.tournamentId}
                    onChange={(e) => {
                      const tid = e.target.value
                      const firstDiv = divisions.find((d) => d.tournamentId === tid)?.id || ''
                      update(m.id, { tournamentId: tid, division: firstDiv })
                    }}
                    className={input}
                  >
                    {tournaments.map((t) => <option key={t.id} value={t.id}>{tournamentLabel(t)}</option>)}
                  </select>
                </label>
                <label>
                  <span className="block text-xs text-ink/60 mb-1">Division / pool</span>
                  <select value={m.division || ''} onChange={(e) => update(m.id, { division: e.target.value })} className={input}>
                    <option value="">— None —</option>
                    {tDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>
                <label>
                  <span className="block text-xs text-ink/60 mb-1">Round</span>
                  <input list="round-options" value={m.round || ''} onChange={(e) => update(m.id, { round: e.target.value })} placeholder="e.g. Semi-final" className={input} />
                </label>
                <label>
                  <span className="block text-xs text-ink/60 mb-1">Venue</span>
                  <input value={m.venue || ''} onChange={(e) => update(m.id, { venue: e.target.value })} className={input} />
                </label>
              </div>

              {/* Teams and score */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-center">
                <SchoolSelect
                  label="Team A"
                  value={m.teamA}
                  onChange={(v) => update(m.id, { teamA: v })}
                  divisionId={m.division}
                  divisions={divisions}
                  teams={teams}
                  divisionLabel={divisionLabel}
                />
                <Score value={m.scoreA} onChange={(v) => update(m.id, { scoreA: v })} />
                <SchoolSelect
                  label="Team B"
                  value={m.teamB}
                  onChange={(v) => update(m.id, { teamB: v })}
                  divisionId={m.division}
                  divisions={divisions}
                  teams={teams}
                  divisionLabel={divisionLabel}
                />
                <Score value={m.scoreB} onChange={(v) => update(m.id, { scoreB: v })} />
              </div>

              {sameTeam && (
                <p className="text-xs text-amber-700">Team A and Team B are currently set to the same school.</p>
              )}

              {/* Status */}
              <div className="flex flex-wrap items-center gap-2">
                <select value={m.status} onChange={(e) => update(m.id, { status: e.target.value })} className="border rounded px-2 py-1 bg-white">
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live</option>
                  <option value="finished">Finished</option>
                </select>
                {m.status === 'upcoming' && (
                  <input value={m.kickoff || ''} onChange={(e) => update(m.id, { kickoff: e.target.value })} placeholder="Kick-off, e.g. 2026-10-11 16:00" className="border rounded px-2 py-1 w-56 bg-white" />
                )}
                {m.status === 'live' && (
                  <label className="flex items-center gap-1">
                    Minute
                    <input type="number" min="0" max="100" value={m.minute} onChange={(e) => update(m.id, { minute: Number(e.target.value) })} className="border rounded px-2 py-1 w-16 bg-white" />
                  </label>
                )}
                {!tournamentById[m.tournamentId] && <span className="text-xs text-red-600">No tournament set</span>}
                <button onClick={() => removeMatch(m)} className="text-red-600 text-xs font-semibold ml-auto">
                  Remove
                </button>
              </div>
            </div>
          )
        })}
        {visible.length === 0 && <p className="text-sm text-ink/50">No matches yet.</p>}
      </div>
    </section>
  )
}
