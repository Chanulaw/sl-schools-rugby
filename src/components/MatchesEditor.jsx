import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getMatches, saveMatches, getTeams, getPlayers, ROUNDS, MATCH_EVENT_TYPES } from '../lib/store.js'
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
  const inDivision = divisionId ? teams.filter((t) => t.division === divisionId) : []
  const inDivNames = new Set(inDivision.map((t) => t.name))
  const allNames = new Set(teams.map((t) => t.name))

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

function MatchTimelineDrawer({ match, players, findTeamByName, onUpdate }) {
  const [team, setTeam] = useState('A')
  const [type, setType] = useState('try')
  const [minute, setMinute] = useState(match.minute || 1)
  const [player, setPlayer] = useState('')

  const events = Array.isArray(match.events) ? match.events : []
  const school = findTeamByName(team === 'A' ? match.teamA : match.teamB)
  const squadNames = school ? players.filter((p) => p.teamId === school.id).map((p) => p.name) : []

  function addEvent(e) {
    e.preventDefault()
    const info = MATCH_EVENT_TYPES.find((t) => t.id === type) || { points: 0 }
    const nextEvent = {
      id: 'ev' + Date.now(),
      minute: Math.max(0, Number(minute) || 0),
      team,
      type,
      player: player.trim(),
      points: info.points,
    }
    const nextEvents = [...events, nextEvent].sort((a, b) => (a.minute || 0) - (b.minute || 0))
    const patch = { events: nextEvents }
    if (info.points > 0) {
      if (team === 'A') patch.scoreA = (match.scoreA || 0) + info.points
      else patch.scoreB = (match.scoreB || 0) + info.points
    }
    onUpdate(patch)
    setPlayer('')
  }

  function removeEvent(ev) {
    const nextEvents = events.filter((x) => x.id !== ev.id)
    const patch = { events: nextEvents }
    if (ev.points > 0) {
      if (ev.team === 'A') patch.scoreA = Math.max(0, (match.scoreA || 0) - ev.points)
      else patch.scoreB = Math.max(0, (match.scoreB || 0) - ev.points)
    }
    onUpdate(patch)
  }

  const listId = `squad-${match.id}-${team}`

  return (
    <div className="bg-ink/[0.03] border border-ink/10 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-pitch">Match Centre Details &amp; Live Timeline</p>
        <Link to={`/matches/${match.id}`} className="text-xs font-semibold text-pitch hover:underline">
          Open Match Centre →
        </Link>
      </div>

      {/* Referee & Summary */}
      <div className="grid md:grid-cols-3 gap-2">
        <label>
          <span className="block text-xs text-ink/60 mb-1">Referee</span>
          <input
            value={match.referee || ''}
            onChange={(e) => onUpdate({ referee: e.target.value })}
            placeholder="e.g. Priyantha Gunaratne"
            className="border rounded px-2 py-1 w-full bg-white"
          />
        </label>
        <label className="md:col-span-2">
          <span className="block text-xs text-ink/60 mb-1">Match report / summary</span>
          <input
            value={match.summary || ''}
            onChange={(e) => onUpdate({ summary: e.target.value })}
            placeholder="Short match summary shown in Match Centre…"
            className="border rounded px-2 py-1 w-full bg-white"
          />
        </label>
      </div>

      {/* Add Event Form */}
      <form onSubmit={addEvent} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end bg-gold/10 rounded-lg p-3">
        <label>
          <span className="block text-xs text-ink/60 mb-1">Team</span>
          <select value={team} onChange={(e) => setTeam(e.target.value)} className="border rounded px-2 py-1 w-full bg-white">
            <option value="A">{match.teamA || 'Team A'}</option>
            <option value="B">{match.teamB || 'Team B'}</option>
          </select>
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Event</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="border rounded px-2 py-1 w-full bg-white">
            {MATCH_EVENT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}{t.points ? ` (+${t.points})` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Minute</span>
          <input
            type="number"
            min="0"
            max="120"
            value={minute}
            onChange={(e) => setMinute(Number(e.target.value))}
            className="border rounded px-2 py-1 w-full bg-white"
          />
        </label>
        <label className="col-span-2">
          <span className="block text-xs text-ink/60 mb-1">Player (optional)</span>
          <input
            list={listId}
            value={player}
            onChange={(e) => setPlayer(e.target.value)}
            placeholder="Type or pick player"
            className="border rounded px-2 py-1 w-full bg-white"
          />
          <datalist id={listId}>
            {squadNames.map((n) => <option key={n} value={n} />)}
          </datalist>
        </label>
        <button className="bg-pitch text-cream font-semibold px-3 py-1.5 rounded col-span-2 md:col-span-1">
          + Log event
        </button>
      </form>

      {/* Logged Events List */}
      {events.length > 0 ? (
        <div className="divide-y divide-ink/10 border border-ink/10 rounded bg-white">
          {events.map((ev) => {
            const info = MATCH_EVENT_TYPES.find((t) => t.id === ev.type)
            const teamName = ev.team === 'A' ? match.teamA : match.teamB
            return (
              <div key={ev.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                <span className="font-display text-sm w-8 text-pitch">{ev.minute}'</span>
                <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${info?.badge || 'bg-ink/10'}`}>
                  {info?.short || ev.type}
                </span>
                <span className="font-semibold">{teamName}</span>
                {ev.player && <span className="text-ink/60">· {ev.player}</span>}
                <button
                  type="button"
                  onClick={() => removeEvent(ev)}
                  className="ml-auto text-red-600 font-semibold hover:underline"
                >
                  Undo
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-xs text-ink/50">No events logged yet. Logging a Try, Conversion, Penalty, or Drop Goal automatically updates the score.</p>
      )}
    </div>
  )
}

export default function MatchesEditor() {
  const matches = useLiveData(getMatches)
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const { tournaments, divisions, tournamentById, tournamentLabel, divisionLabel, findTeamByName } = useLookups()
  const [filter, setFilter] = useState('')
  const [openId, setOpenId] = useState(null)

  function update(id, patch) {
    saveMatches(matches.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }
  function addMatch() {
    const tournamentId = filter || tournaments[0]?.id
    if (!tournamentId) return window.alert('Create a tournament first.')
    const division = divisions.find((d) => d.tournamentId === tournamentId)?.id || ''
    const pool = division ? teams.filter((t) => t.division === division) : teams
    const fallbackPool = pool.length >= 2 ? pool : teams
    const teamA = fallbackPool[0]?.name || ''
    const teamB = fallbackPool[1]?.name || ''
    saveMatches([
      {
        id: 'm' + Date.now(), tournamentId, division, round: '', teamA, teamB,
        scoreA: 0, scoreB: 0, status: 'upcoming', minute: 0, venue: 'TBC', kickoff: '',
        referee: '', summary: '', events: [],
      },
      ...matches,
    ])
  }
  function removeMatch(m) {
    if (window.confirm(`Delete ${m.teamA || 'Team A'} vs ${m.teamB || 'Team B'}?`)) {
      if (openId === m.id) setOpenId(null)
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
          const evCount = Array.isArray(m.events) ? m.events.length : 0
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

              {/* Status & Actions */}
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

                <div className="ml-auto flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenId(openId === m.id ? null : m.id)}
                    className="text-pitch text-xs font-semibold hover:underline"
                  >
                    {openId === m.id ? 'Hide timeline' : `Timeline & Details (${evCount})`}
                  </button>
                  <button onClick={() => removeMatch(m)} className="text-red-600 text-xs font-semibold">
                    Remove
                  </button>
                </div>
              </div>

              {openId === m.id && (
                <MatchTimelineDrawer
                  match={m}
                  players={players}
                  findTeamByName={findTeamByName}
                  onUpdate={(patch) => update(m.id, patch)}
                />
              )}
            </div>
          )
        })}
        {visible.length === 0 && <p className="text-sm text-ink/50">No matches yet.</p>}
      </div>
    </section>
  )
}
