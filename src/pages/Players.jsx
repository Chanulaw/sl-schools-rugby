import { Link, useSearchParams } from 'react-router-dom'
import { getTeams, getPlayers, playerPoints } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'

export function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

export function PlayerCard({ player, school, schoolId }) {
  const pts = playerPoints(player)
  const hasStats = (player.matches || 0) > 0 || pts > 0 || (player.tries || 0) > 0
  return (
    <div className="bg-white rounded-lg border border-ink/10 overflow-hidden flex flex-col">
      <div className="relative bg-pitch aspect-[4/3] flex items-center justify-center">
        {player.photo ? (
          <img src={player.photo} alt={player.name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-display text-6xl text-cream/80">{initials(player.name)}</span>
        )}
        {player.number !== '' && player.number != null && (
          <span className="absolute top-3 left-3 bg-gold text-ink font-display text-xl px-2.5 py-0.5 rounded">
            {player.number}
          </span>
        )}
        {player.captain && (
          <span className="absolute top-3 right-3 bg-ink text-gold text-xs font-bold px-2 py-1 rounded">
            CAPTAIN
          </span>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-display text-xl leading-tight">{player.name}</h3>
        <p className="text-sm text-pitch font-semibold">{player.position}</p>
        {school && (
          <p className="text-xs text-ink/50 mb-3">
            {schoolId ? (
              <Link to={`/schools/${schoolId}`} className="hover:text-pitch hover:underline">
                {school}
              </Link>
            ) : (
              school
            )}
          </p>
        )}
        {hasStats && (
          <dl className="grid grid-cols-3 gap-2 text-center text-xs bg-gold/10 rounded px-2 py-2 mb-3">
            <div>
              <dt className="text-ink/50">Matches</dt>
              <dd className="font-bold">{player.matches || 0}</dd>
            </div>
            <div>
              <dt className="text-ink/50">Tries</dt>
              <dd className="font-bold">{player.tries || 0}</dd>
            </div>
            <div>
              <dt className="text-ink/50">Pts</dt>
              <dd className="font-bold text-pitch">{pts}</dd>
            </div>
          </dl>
        )}
        <dl className="grid grid-cols-3 gap-2 text-center text-xs border-t border-ink/10 pt-3 mt-auto">
          <div>
            <dt className="text-ink/50">Grade</dt>
            <dd className="font-semibold">{player.grade || '–'}</dd>
          </div>
          <div>
            <dt className="text-ink/50">Height</dt>
            <dd className="font-semibold">{player.height ? `${player.height} cm` : '–'}</dd>
          </div>
          <div>
            <dt className="text-ink/50">Weight</dt>
            <dd className="font-semibold">{player.weight ? `${player.weight} kg` : '–'}</dd>
          </div>
        </dl>
        {player.bio && <p className="text-sm text-ink/70 mt-3">{player.bio}</p>}
      </div>
    </div>
  )
}

export default function Players() {
  const { divisions, divisionLabel } = useLookups()
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const [params, setParams] = useSearchParams()
  const schoolId = params.get('school') || ''
  const query = (params.get('q') || '').toLowerCase()

  const teamName = Object.fromEntries(teams.map((t) => [t.id, t.name]))

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const visible = players
    .filter((p) => teamName[p.teamId]) // hide players whose school was removed
    .filter((p) => !schoolId || p.teamId === schoolId)
    .filter((p) => !query || p.name.toLowerCase().includes(query))
    .sort((a, b) => (Number(a.number) || 99) - (Number(b.number) || 99))

  return (
    <div className="max-w-6xl mx-auto px-5 py-16">
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-2">
        <h1 className="font-display text-4xl">
          {schoolId && teamName[schoolId] ? teamName[schoolId].toUpperCase() : 'PLAYERS'}
        </h1>
        {schoolId && teamName[schoolId] && (
          <Link to={`/schools/${schoolId}`} className="text-sm font-semibold text-pitch hover:underline">
            View school profile →
          </Link>
        )}
      </div>
      <p className="text-ink/60 mb-8">Player profiles for every school in the league.</p>

      <div className="flex flex-col sm:flex-row gap-3 mb-10">
        <select
          value={schoolId}
          onChange={(e) => setParam('school', e.target.value)}
          className="border border-ink/20 rounded px-3 py-2 bg-white"
        >
          <option value="">All schools</option>
          {divisions.map((d) => (
            <optgroup key={d.id} label={divisionLabel(d)}>
              {teams
                .filter((t) => t.division === d.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
            </optgroup>
          ))}
        </select>
        <input
          value={params.get('q') || ''}
          onChange={(e) => setParam('q', e.target.value)}
          placeholder="Search player name…"
          className="border border-ink/20 rounded px-3 py-2 flex-1"
        />
      </div>

      {visible.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visible.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              school={schoolId ? null : teamName[p.teamId]}
              schoolId={schoolId ? null : p.teamId}
            />
          ))}
        </div>
      ) : (
        <p className="text-ink/50">No player profiles found.</p>
      )}
    </div>
  )
}
