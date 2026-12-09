import { useLookups } from '../lib/useLookups.js'

// Age group + tournament dropdowns that read/write the URL (?age=&tournament=)
// so filtered pages can be bookmarked and shared.
export default function TournamentFilter({ params, setParams, allowAllTournaments = true, onlyIds }) {
  const { ageGroups, tournaments, tournamentLabel } = useLookups()
  const age = params.get('age') || ''
  const tournament = params.get('tournament') || ''

  const options = tournaments
    .filter((t) => !age || t.ageGroup === age)
    .filter((t) => !onlyIds || onlyIds.includes(t.id))

  function update(patch) {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="flex flex-wrap gap-2">
        {[{ id: '', name: 'All ages' }, ...ageGroups].map((a) => (
          <button
            key={a.id}
            onClick={() => update({ age: a.id, tournament: '' })}
            className={`px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
              age === a.id ? 'bg-pitch text-cream border-pitch' : 'border-ink/20 hover:border-pitch'
            }`}
          >
            {a.name}
          </button>
        ))}
      </div>
      <select
        value={tournament}
        onChange={(e) => update({ tournament: e.target.value })}
        className="border border-ink/20 rounded px-3 py-1.5 bg-white text-sm sm:ml-auto"
      >
        {allowAllTournaments && <option value="">All tournaments</option>}
        {!allowAllTournaments && options.length === 0 && <option value="">No tournaments</option>}
        {options.map((t) => (
          <option key={t.id} value={t.id}>{tournamentLabel(t, { withAge: !age })}</option>
        ))}
      </select>
    </div>
  )
}
