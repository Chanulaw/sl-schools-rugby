import { Link, useSearchParams } from 'react-router-dom'
import { getMatches } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'

const TYPE_STYLE = {
  league: 'bg-pitch text-cream',
  knockout: 'bg-gold text-ink',
  sevens: 'bg-ink text-gold',
}

export default function Tournaments() {
  const { ageGroups, tournaments, divisions, typeLabel } = useLookups()
  const matches = useLiveData(getMatches)
  const [params, setParams] = useSearchParams()
  const age = params.get('age') || ''
  const season = params.get('season') || ''

  const seasons = [...new Set(tournaments.map((t) => t.season).filter(Boolean))].sort().reverse()

  function update(key, value) {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true })
  }

  const visible = tournaments
    .filter((t) => !age || t.ageGroup === age)
    .filter((t) => !season || t.season === season)

  // Group by age group, keeping the admin-defined age group order.
  const groups = ageGroups
    .map((a) => ({ age: a, items: visible.filter((t) => t.ageGroup === a.id) }))
    .filter((g) => g.items.length)

  return (
    <div className="max-w-6xl mx-auto px-5 py-16">
      <h1 className="font-display text-4xl mb-2">TOURNAMENTS</h1>
      <p className="text-ink/60 mb-8">Every competition in the schools rugby calendar, by age group.</p>

      <div className="flex flex-col sm:flex-row gap-3 mb-10">
        <div className="flex flex-wrap gap-2">
          {[{ id: '', name: 'All ages' }, ...ageGroups].map((a) => (
            <button
              key={a.id}
              onClick={() => update('age', a.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                age === a.id ? 'bg-pitch text-cream border-pitch' : 'border-ink/20 hover:border-pitch'
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>
        {seasons.length > 1 && (
          <select
            value={season}
            onChange={(e) => update('season', e.target.value)}
            className="border border-ink/20 rounded px-3 py-1.5 bg-white text-sm sm:ml-auto"
          >
            <option value="">All seasons</option>
            {seasons.map((s) => <option key={s}>{s}</option>)}
          </select>
        )}
      </div>

      {groups.map(({ age: a, items }) => (
        <section key={a.id} className="mb-12">
          <h2 className="font-display text-2xl mb-4">{a.name.toUpperCase()}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((t) => {
              const tm = matches.filter((m) => m.tournamentId === t.id)
              const live = tm.filter((m) => m.status === 'live').length
              const divCount = divisions.filter((d) => d.tournamentId === t.id).length
              return (
                <Link
                  key={t.id}
                  to={`/tournaments/${t.id}`}
                  className="group bg-white border border-ink/10 rounded-lg p-5 hover:border-pitch hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${TYPE_STYLE[t.type] || 'bg-ink/10'}`}>
                      {typeLabel(t.type).toUpperCase()}
                    </span>
                    {live > 0 && (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-red-600">
                        <span className="live-dot w-2 h-2 rounded-full bg-red-500 inline-block" />
                        {live} LIVE
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl leading-tight group-hover:text-pitch">{t.name}</h3>
                  <p className="text-sm text-ink/60 mb-4">{t.season} season</p>
                  <p className="text-xs text-ink/50">
                    {tm.length} match{tm.length === 1 ? '' : 'es'}
                    {divCount ? ` · ${divCount} division${divCount === 1 ? '' : 's'}` : ''}
                  </p>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
      {groups.length === 0 && <p className="text-ink/50">No tournaments found.</p>}
    </div>
  )
}
