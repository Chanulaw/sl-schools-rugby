import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getTeams, getPlayers, getMatches, playerPoints } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { useFavorites } from '../lib/prefs.js'
import MatchCard from '../components/MatchCard.jsx'
import StartingXVPitch from '../components/StartingXVPitch.jsx'
import { PlayerCard, initials } from './Players.jsx'

export default function School() {
  const { id } = useParams()
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const allMatches = useLiveData(getMatches)
  const { divisionById, tournamentById, tournamentLabel } = useLookups()
  const { isFavorite, toggleFavorite } = useFavorites()
  const [tab, setTab] = useState('pitch')

  const school = teams.find((t) => t.id === id)
  if (!school) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-24 text-center">
        <p className="text-ink/60 mb-4">That school profile doesn't exist.</p>
        <Link to="/teams" className="text-pitch font-semibold hover:underline">← Back to standings</Link>
      </div>
    )
  }

  const division = divisionById[school.division]
  const tournament = division && tournamentById[division.tournamentId]

  // Position in its division table
  const divTeams = teams
    .filter((t) => t.division === school.division)
    .sort((a, b) => b.points - a.points)
  const rank = divTeams.findIndex((t) => t.id === school.id) + 1

  const squad = players
    .filter((p) => p.teamId === school.id)
    .sort((a, b) => (Number(a.number) || 99) - (Number(b.number) || 99))

  const captain = squad.find((p) => p.captain)
  const topScorers = [...squad]
    .filter((p) => playerPoints(p) > 0 || (p.tries || 0) > 0)
    .sort((a, b) => playerPoints(b) - playerPoints(a) || (b.tries || 0) - (a.tries || 0))

  const schoolLower = school.name.trim().toLowerCase()
  const matches = allMatches.filter(
    (m) =>
      m.teamA.trim().toLowerCase() === schoolLower ||
      m.teamB.trim().toLowerCase() === schoolLower,
  )
  const liveMatches = matches.filter((m) => m.status === 'live')
  const upcomingMatches = matches.filter((m) => m.status === 'upcoming')
  const finishedMatches = matches.filter((m) => m.status === 'finished')

  const played = (school.wins || 0) + (school.losses || 0) + (school.draws || 0)

  const TABS = [
    { id: 'pitch', label: 'Starting XV Pitch' },
    { id: 'squad', label: `Squad (${squad.length})` },
    { id: 'matches', label: `Matches (${matches.length})` },
    { id: 'leaders', label: `Top Performers (${topScorers.length})` },
  ]

  return (
    <div>
      {/* School Hero */}
      <section className="text-cream" style={{ backgroundColor: school.color || '#173A2E' }}>
        <div className="max-w-6xl mx-auto px-5 py-12">
          <Link to="/teams" className="text-sm text-cream/70 hover:text-cream">
            ← Standings
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mt-5">
            <div className="w-24 h-24 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center overflow-hidden shrink-0">
              {school.crest ? (
                <img src={school.crest} alt={`${school.name} crest`} className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-4xl text-cream">{initials(school.name)}</span>
              )}
            </div>

            <div className="flex-1">
              {(tournament || division) && (
                <p className="text-gold-light text-xs font-semibold tracking-wider uppercase mb-1">
                  {tournament ? (
                    <Link to={`/tournaments/${tournament.id}`} className="hover:underline">
                      {tournamentLabel(tournament)}
                    </Link>
                  ) : null}
                  {tournament && division ? ' · ' : ''}
                  {division?.name}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-4xl md:text-5xl leading-tight">
                  {school.name.toUpperCase()}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleFavorite(school.id)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${isFavorite(school.id)
                      ? 'bg-gold text-ink border-gold'
                      : 'border-cream/40 text-cream hover:bg-white/10'
                    }`}
                >
                  {isFavorite(school.id) ? '★ Favourited' : '☆ Add to favourites'}
                </button>
              </div>
              {school.about && <p className="text-cream/80 max-w-2xl mt-2 text-sm">{school.about}</p>}

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-cream/80 mt-4">
                {school.city && <span><strong className="text-cream">City:</strong> {school.city}</span>}
                {school.ground && <span><strong className="text-cream">Home ground:</strong> {school.ground}</span>}
                {school.coach && <span><strong className="text-cream">Head coach:</strong> {school.coach}</span>}
                {captain && <span><strong className="text-cream">Captain:</strong> {captain.name}</span>}
                {school.founded && <span><strong className="text-cream">Rugby est.:</strong> {school.founded}</span>}
              </div>
            </div>
          </div>

          {/* Season Stats Bar */}
          <dl className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-8 pt-6 border-t border-white/15 text-center">
            <div className="bg-black/15 rounded-lg py-3 px-2">
              <dt className="text-[11px] uppercase tracking-wide text-cream/70">Division Rank</dt>
              <dd className="font-display text-3xl text-gold-light">{rank ? `#${rank}` : '–'}</dd>
            </div>
            <div className="bg-black/15 rounded-lg py-3 px-2">
              <dt className="text-[11px] uppercase tracking-wide text-cream/70">Played</dt>
              <dd className="font-display text-3xl">{played}</dd>
            </div>
            <div className="bg-black/15 rounded-lg py-3 px-2">
              <dt className="text-[11px] uppercase tracking-wide text-cream/70">W – D – L</dt>
              <dd className="font-display text-3xl">{school.wins}–{school.draws}–{school.losses}</dd>
            </div>
            <div className="bg-black/15 rounded-lg py-3 px-2">
              <dt className="text-[11px] uppercase tracking-wide text-cream/70">League Pts</dt>
              <dd className="font-display text-3xl">{school.points}</dd>
            </div>
            <div className="bg-black/15 rounded-lg py-3 px-2 col-span-2 sm:col-span-1">
              <dt className="text-[11px] uppercase tracking-wide text-cream/70">Squad Size</dt>
              <dd className="font-display text-3xl">{squad.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Tabs & Content */}
      <div className="max-w-6xl mx-auto px-5 py-10">
        <div className="flex flex-wrap gap-1 border-b border-ink/10 mb-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-semibold -mb-px border-b-2 transition-colors ${tab === t.id ? 'border-gold text-ink' : 'border-transparent text-ink/50 hover:text-ink'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'pitch' && <StartingXVPitch school={school} squad={squad} />}

        {tab === 'squad' && (
          squad.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {squad.map((p) => <PlayerCard key={p.id} player={p} />)}
            </div>
          ) : (
            <p className="text-ink/50">No players added for {school.name} yet.</p>
          )
        )}

        {tab === 'matches' && (
          matches.length > 0 ? (
            <div className="space-y-10">
              {[
                { title: 'LIVE NOW', list: liveMatches },
                { title: 'UPCOMING', list: upcomingMatches },
                { title: 'RESULTS', list: finishedMatches },
              ].map((g) =>
                g.list.length > 0 ? (
                  <div key={g.title}>
                    <h2 className="font-display text-2xl mb-4">{g.title}</h2>
                    <div className="grid md:grid-cols-2 gap-5">
                      {g.list.map((m) => <MatchCard key={m.id} match={m} />)}
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          ) : (
            <p className="text-ink/50">No matches recorded for {school.name} yet.</p>
          )
        )}

        {tab === 'leaders' && (
          topScorers.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-pitch text-cream text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Player</th>
                    <th className="px-4 py-3 font-semibold text-center">M</th>
                    <th className="px-4 py-3 font-semibold text-center">T</th>
                    <th className="px-4 py-3 font-semibold text-center">C</th>
                    <th className="px-4 py-3 font-semibold text-center">P</th>
                    <th className="px-4 py-3 font-semibold text-center">DG</th>
                    <th className="px-4 py-3 font-semibold text-center">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {topScorers.map((p, i) => (
                    <tr key={p.id} className={i % 2 ? 'bg-ink/[0.02]' : ''}>
                      <td className="px-4 py-3 text-ink/50">{i + 1}</td>
                      <td className="px-4 py-3 font-semibold">
                        {p.name} <span className="text-xs text-ink/50 font-normal">· {p.position}</span>
                      </td>
                      <td className="px-4 py-3 text-center">{p.matches || 0}</td>
                      <td className="px-4 py-3 text-center">{p.tries || 0}</td>
                      <td className="px-4 py-3 text-center">{p.conversions || 0}</td>
                      <td className="px-4 py-3 text-center">{p.penalties || 0}</td>
                      <td className="px-4 py-3 text-center">{p.dropGoals || 0}</td>
                      <td className="px-4 py-3 text-center font-bold text-pitch">{playerPoints(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-ink/50">No scoring stats recorded for {school.name} players yet.</p>
          )
        )}
      </div>
    </div>
  )
}
