import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getTeams, getPlayers, playerPoints } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import TournamentFilter from '../components/TournamentFilter.jsx'
import SchoolBadge from '../components/SchoolBadge.jsx'
import { initials } from './Players.jsx'

function kickingPoints(p) {
  return (Number(p.conversions) || 0) * 2 + (Number(p.penalties) || 0) * 3 + (Number(p.dropGoals) || 0) * 3
}

const BOARDS = [
  {
    id: 'points',
    label: 'Top Points',
    metricLabel: 'Pts',
    value: (p) => playerPoints(p),
    sort: (a, b) => playerPoints(b) - playerPoints(a) || (b.tries || 0) - (a.tries || 0),
    keep: (p) => playerPoints(p) > 0,
  },
  {
    id: 'tries',
    label: 'Top Try Scorers',
    metricLabel: 'Tries',
    value: (p) => Number(p.tries) || 0,
    sort: (a, b) => (b.tries || 0) - (a.tries || 0) || playerPoints(b) - playerPoints(a),
    keep: (p) => (Number(p.tries) || 0) > 0,
  },
  {
    id: 'kicking',
    label: 'Goal Kickers',
    metricLabel: 'Kick Pts',
    value: (p) => kickingPoints(p),
    sort: (a, b) => kickingPoints(b) - kickingPoints(a) || (b.conversions || 0) - (a.conversions || 0),
    keep: (p) => kickingPoints(p) > 0,
  },
  {
    id: 'discipline',
    label: 'Discipline',
    metricLabel: 'Cards',
    value: (p) => (Number(p.yellowCards) || 0) + (Number(p.redCards) || 0),
    sort: (a, b) =>
      ((b.redCards || 0) * 3 + (b.yellowCards || 0)) - ((a.redCards || 0) * 3 + (a.yellowCards || 0)),
    keep: (p) => (Number(p.yellowCards) || 0) + (Number(p.redCards) || 0) > 0,
  },
]

function PodiumCard({ rank, player, team, metricValue, metricLabel }) {
  const accent = rank === 1 ? 'border-gold bg-gold/10' : 'border-ink/10 bg-white'
  return (
    <div className={`rounded-lg border p-4 flex items-center gap-4 ${accent}`}>
      <div className="relative shrink-0">
        <div className="w-14 h-14 rounded-full bg-pitch text-cream flex items-center justify-center overflow-hidden font-display text-xl">
          {player.photo ? <img src={player.photo} alt={player.name} className="w-full h-full object-cover" /> : initials(player.name)}
        </div>
        <span className="absolute -top-1 -left-1 w-6 h-6 rounded-full bg-gold text-ink font-display text-xs flex items-center justify-center shadow">
          {rank}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg leading-tight truncate">{player.name}</p>
        <p className="text-xs text-ink/60 truncate">
          {player.position} ·{' '}
          <Link to={`/schools/${team.id}`} className="font-semibold text-pitch hover:underline">
            {team.name}
          </Link>
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="font-display text-3xl text-pitch leading-none">{metricValue}</p>
        <p className="text-[11px] text-ink/50 uppercase tracking-wide">{metricLabel}</p>
      </div>
    </div>
  )
}

export default function Leaderboards() {
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const { divisionById, tournamentById } = useLookups()
  const [params, setParams] = useSearchParams()
  const [boardId, setBoardId] = useState('points')

  const age = params.get('age') || ''
  const tournamentId = params.get('tournament') || ''
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))

  const board = BOARDS.find((b) => b.id === boardId) || BOARDS[0]

  const ranked = players
    .filter((p) => {
      const team = teamById[p.teamId]
      if (!team) return false
      const div = divisionById[team.division]
      if (tournamentId && div?.tournamentId !== tournamentId) return false
      if (age && tournamentById[div?.tournamentId]?.ageGroup !== age) return false
      return board.keep(p)
    })
    .sort(board.sort)

  return (
    <div className="max-w-5xl mx-auto px-5 py-16">
      <h1 className="font-display text-4xl mb-2">LEADERBOARDS</h1>
      <p className="text-ink/60 mb-8">Top try scorers, points leaders, goal kickers, and discipline across the league.</p>

      <div className="mb-8">
        <TournamentFilter params={params} setParams={setParams} />
      </div>

      <div className="flex flex-wrap gap-1 border-b border-ink/10 mb-8">
        {BOARDS.map((b) => (
          <button
            key={b.id}
            onClick={() => setBoardId(b.id)}
            className={`px-4 py-2 text-sm font-semibold -mb-px border-b-2 transition-colors ${
              board.id === b.id ? 'border-gold text-ink' : 'border-transparent text-ink/50 hover:text-ink'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {ranked.length === 0 ? (
        <p className="text-ink/50">No player stats recorded for this filter yet.</p>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {ranked.slice(0, 3).map((p, i) => (
              <PodiumCard
                key={p.id}
                rank={i + 1}
                player={p}
                team={teamById[p.teamId]}
                metricValue={board.value(p)}
                metricLabel={board.metricLabel}
              />
            ))}
          </div>

          <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-pitch text-cream text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Player</th>
                  <th className="px-4 py-3 font-semibold">School</th>
                  <th className="px-4 py-3 font-semibold text-center">M</th>
                  {board.id === 'points' && (
                    <>
                      <th className="px-4 py-3 font-semibold text-center">T</th>
                      <th className="px-4 py-3 font-semibold text-center">C</th>
                      <th className="px-4 py-3 font-semibold text-center">P</th>
                      <th className="px-4 py-3 font-semibold text-center">DG</th>
                      <th className="px-4 py-3 font-semibold text-center">Pts</th>
                    </>
                  )}
                  {board.id === 'tries' && (
                    <>
                      <th className="px-4 py-3 font-semibold text-center">Tries</th>
                      <th className="px-4 py-3 font-semibold text-center">Pts</th>
                    </>
                  )}
                  {board.id === 'kicking' && (
                    <>
                      <th className="px-4 py-3 font-semibold text-center">Conv</th>
                      <th className="px-4 py-3 font-semibold text-center">Pen</th>
                      <th className="px-4 py-3 font-semibold text-center">DG</th>
                      <th className="px-4 py-3 font-semibold text-center">Kick Pts</th>
                    </>
                  )}
                  {board.id === 'discipline' && (
                    <>
                      <th className="px-4 py-3 font-semibold text-center">Yellow</th>
                      <th className="px-4 py-3 font-semibold text-center">Red</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {ranked.map((p, i) => {
                  const team = teamById[p.teamId]
                  return (
                    <tr key={p.id} className={i % 2 ? 'bg-ink/[0.02]' : ''}>
                      <td className="px-4 py-3 text-ink/50 font-semibold">{i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-pitch text-cream flex items-center justify-center overflow-hidden shrink-0 font-display text-xs">
                            {p.photo ? <img src={p.photo} alt="" className="w-full h-full object-cover" /> : initials(p.name)}
                          </div>
                          <div>
                            <p className="font-semibold leading-tight">
                              {p.name} {p.captain && <span className="text-xs text-gold font-bold">(C)</span>}
                            </p>
                            <p className="text-xs text-ink/50">{p.position}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/schools/${team.id}`} className="inline-flex items-center gap-2 font-semibold text-pitch hover:underline">
                          <SchoolBadge school={team} size="xs" />
                          <span>{team.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-center text-ink/70">{p.matches || 0}</td>

                      {board.id === 'points' && (
                        <>
                          <td className="px-4 py-3 text-center">{p.tries || 0}</td>
                          <td className="px-4 py-3 text-center">{p.conversions || 0}</td>
                          <td className="px-4 py-3 text-center">{p.penalties || 0}</td>
                          <td className="px-4 py-3 text-center">{p.dropGoals || 0}</td>
                          <td className="px-4 py-3 text-center font-bold text-pitch">{playerPoints(p)}</td>
                        </>
                      )}
                      {board.id === 'tries' && (
                        <>
                          <td className="px-4 py-3 text-center font-bold text-pitch">{p.tries || 0}</td>
                          <td className="px-4 py-3 text-center">{playerPoints(p)}</td>
                        </>
                      )}
                      {board.id === 'kicking' && (
                        <>
                          <td className="px-4 py-3 text-center">{p.conversions || 0}</td>
                          <td className="px-4 py-3 text-center">{p.penalties || 0}</td>
                          <td className="px-4 py-3 text-center">{p.dropGoals || 0}</td>
                          <td className="px-4 py-3 text-center font-bold text-pitch">{kickingPoints(p)}</td>
                        </>
                      )}
                      {board.id === 'discipline' && (
                        <>
                          <td className="px-4 py-3 text-center">
                            {p.yellowCards > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded bg-yellow-200 text-yellow-900 font-bold text-xs">
                                {p.yellowCards}
                              </span>
                            ) : 0}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {p.redCards > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded bg-red-200 text-red-900 font-bold text-xs">
                                {p.redCards}
                              </span>
                            ) : 0}
                          </td>
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
