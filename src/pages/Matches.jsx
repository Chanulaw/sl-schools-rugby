import { useSearchParams } from 'react-router-dom'
import { getMatches } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import MatchCard from '../components/MatchCard.jsx'
import TournamentFilter from '../components/TournamentFilter.jsx'

function Group({ title, matches }) {
  if (matches.length === 0) return null
  return (
    <div className="mb-10">
      <h2 className="font-display text-2xl mb-4">{title}</h2>
      <div className="grid md:grid-cols-2 gap-5">
        {matches.map((m) => (
          <MatchCard key={m.id} match={m} />
        ))}
      </div>
    </div>
  )
}

export default function Matches() {
  const all = useLiveData(getMatches)
  const { tournamentById } = useLookups()
  const [params, setParams] = useSearchParams()
  const age = params.get('age') || ''
  const tournament = params.get('tournament') || ''

  const matches = all
    .filter((m) => !tournament || m.tournamentId === tournament)
    .filter((m) => !age || tournamentById[m.tournamentId]?.ageGroup === age)

  const live = matches.filter((m) => m.status === 'live')
  const upcoming = matches.filter((m) => m.status === 'upcoming')
  const finished = matches.filter((m) => m.status === 'finished')

  return (
    <div className="max-w-5xl mx-auto px-5 py-16">
      <h1 className="font-display text-4xl mb-2">MATCHES</h1>
      <p className="text-ink/60 mb-8">Scores update the moment an admin saves a change.</p>
      <div className="mb-10">
        <TournamentFilter params={params} setParams={setParams} />
      </div>
      <Group title="LIVE NOW" matches={live} />
      <Group title="UPCOMING" matches={upcoming} />
      <Group title="RESULTS" matches={finished} />
      {matches.length === 0 && <p className="text-ink/50">No matches found.</p>}
    </div>
  )
}
