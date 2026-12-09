import { Link, useSearchParams } from 'react-router-dom'
import { getTeams } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import StandingsTable from '../components/StandingsTable.jsx'
import TournamentFilter from '../components/TournamentFilter.jsx'

export default function Teams() {
  const teams = useLiveData(getTeams)
  const { tournaments, divisions, tournamentLabel } = useLookups()
  const [params, setParams] = useSearchParams()
  const age = params.get('age') || ''

  // Only tournaments that actually have standings tables.
  const withTables = tournaments.filter((t) => divisions.some((d) => d.tournamentId === t.id))
  const candidates = withTables.filter((t) => !age || t.ageGroup === age)
  const selected =
    candidates.find((t) => t.id === params.get('tournament')) || candidates[0] || null
  const tDivisions = selected ? divisions.filter((d) => d.tournamentId === selected.id) : []

  // Keep the dropdown in sync with the tournament actually shown.
  const shownParams = new URLSearchParams(params)
  if (selected) shownParams.set('tournament', selected.id)

  return (
    <div className="max-w-5xl mx-auto px-5 py-16">
      <h1 className="font-display text-4xl mb-2">STANDINGS</h1>
      <p className="text-ink/60 mb-8">
        Updated automatically as results are entered from the admin page.
      </p>

      <div className="mb-10">
        <TournamentFilter
          params={shownParams}
          setParams={setParams}
          allowAllTournaments={false}
          onlyIds={withTables.map((t) => t.id)}
        />
      </div>

      {selected ? (
        <>
          <div className="flex items-baseline justify-between mb-6">
            <p className="font-semibold text-pitch">{tournamentLabel(selected)}</p>
            <Link to={`/tournaments/${selected.id}`} className="text-sm font-semibold text-pitch hover:underline">
              Tournament page →
            </Link>
          </div>
          {tDivisions.map((d) => (
            <StandingsTable
              key={d.id}
              title={d.name.toUpperCase()}
              teams={teams.filter((t) => t.division === d.id)}
            />
          ))}
        </>
      ) : (
        <p className="text-ink/50">No standings tables for this age group yet.</p>
      )}
    </div>
  )
}
