import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getMatches, getTeams, KNOCKOUT_ORDER } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import MatchCard from '../components/MatchCard.jsx'
import StandingsTable from '../components/StandingsTable.jsx'
import SchoolBadge from '../components/SchoolBadge.jsx'

function BracketMatch({ match, findTeamByName }) {
  const done = match.status === 'finished'
  const live = match.status === 'live'
  const showScore = match.status !== 'upcoming'
  const winA = done && match.scoreA > match.scoreB
  const winB = done && match.scoreB > match.scoreA
  const row = (name, score, win) => {
    const school = findTeamByName(name)
    return (
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 border-l-[3px] ${win ? 'font-bold text-pitch' : ''}`}
        style={{ borderLeftColor: school?.color || 'transparent' }}
      >
        <span className="flex items-center gap-2 min-w-0">
          <SchoolBadge school={school} name={name} size="xs" />
          {school ? (
            <Link to={`/schools/${school.id}`} className="truncate hover:underline">
              {name}
            </Link>
          ) : (
            <span className="truncate">{name}</span>
          )}
        </span>
        <span className="font-display shrink-0">{showScore ? score : ''}</span>
      </div>
    )
  }
  return (
    <div className={`bg-white border rounded-lg text-sm divide-y divide-ink/10 ${live ? 'border-red-400' : 'border-ink/10'}`}>
      {row(match.teamA, match.scoreA, winA)}
      {row(match.teamB, match.scoreB, winB)}
      <p className="px-3 py-1 text-[11px] text-ink/50">
        {live ? <span className="text-red-600 font-bold">LIVE · {match.minute}'</span> : done ? 'Full time' : match.kickoff || 'TBC'}
        {match.venue ? ` · ${match.venue}` : ''}
      </p>
    </div>
  )
}

function Bracket({ matches, findTeamByName }) {
  const rounds = KNOCKOUT_ORDER
    .map((r) => ({ round: r, items: matches.filter((m) => m.round === r) }))
    .filter((r) => r.items.length)
  if (!rounds.length) return <p className="text-ink/50">No knockout matches yet.</p>
  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 min-w-max">
        {rounds.map(({ round, items }) => (
          <div key={round} className="w-64 flex flex-col">
            <h3 className="font-display text-lg mb-3 text-center">{round.toUpperCase()}</h3>
            <div className="flex-1 flex flex-col justify-around gap-4">
              {items.map((m) => <BracketMatch key={m.id} match={m} findTeamByName={findTeamByName} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Fixtures({ matches }) {
  if (!matches.length) return <p className="text-ink/50">No matches scheduled yet.</p>
  const order = ['live', 'upcoming', 'finished']
  const titles = { live: 'LIVE NOW', upcoming: 'UPCOMING', finished: 'RESULTS' }
  return order.map((status) => {
    const list = matches.filter((m) => m.status === status)
    if (!list.length) return null
    return (
      <div key={status} className="mb-10">
        <h3 className="font-display text-xl mb-4">{titles[status]}</h3>
        <div className="grid md:grid-cols-2 gap-5">
          {list.map((m) => <MatchCard key={m.id} match={m} />)}
        </div>
      </div>
    )
  })
}

export default function Tournament() {
  const { id } = useParams()
  const { tournamentById, ageGroupById, divisions, typeLabel, findTeamByName } = useLookups()
  const allMatches = useLiveData(getMatches)
  const teams = useLiveData(getTeams)
  const tournament = tournamentById[id]

  const tDivisions = divisions.filter((d) => d.tournamentId === id)
  const matches = allMatches.filter((m) => m.tournamentId === id)
  const hasBracket = matches.some((m) => KNOCKOUT_ORDER.includes(m.round))

  const tabs = [
    hasBracket && { id: 'bracket', label: 'Bracket' },
    tDivisions.length > 0 && { id: 'standings', label: 'Standings' },
    { id: 'fixtures', label: 'Fixtures & results' },
  ].filter(Boolean)
  const [tab, setTab] = useState(null)
  const active = tabs.find((t) => t.id === tab) ? tab : tabs[0].id

  if (!tournament) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-24 text-center">
        <p className="text-ink/60 mb-4">That tournament doesn't exist.</p>
        <Link to="/tournaments" className="text-pitch font-semibold hover:underline">← All tournaments</Link>
      </div>
    )
  }

  const age = ageGroupById[tournament.ageGroup]

  return (
    <div>
      <section className="bg-pitch text-cream">
        <div className="max-w-6xl mx-auto px-5 py-12">
          <Link to="/tournaments" className="text-sm text-cream/60 hover:text-cream">← All tournaments</Link>
          <p className="text-gold-light font-semibold tracking-wide mt-4 mb-1">
            {[age?.name, tournament.season, typeLabel(tournament.type)].filter(Boolean).join(' · ').toUpperCase()}
          </p>
          <h1 className="font-display text-5xl">{tournament.name.toUpperCase()}</h1>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 py-10">
        <div className="flex gap-1 border-b border-ink/10 mb-8">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-semibold -mb-px border-b-2 ${
                active === t.id ? 'border-gold text-ink' : 'border-transparent text-ink/50 hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {active === 'bracket' && <Bracket matches={matches} findTeamByName={findTeamByName} />}
        {active === 'standings' &&
          tDivisions.map((d) => (
            <StandingsTable
              key={d.id}
              title={d.name.toUpperCase()}
              teams={teams.filter((t) => t.division === d.id)}
            />
          ))}
        {active === 'fixtures' && <Fixtures matches={matches} />}
      </div>
    </div>
  )
}
