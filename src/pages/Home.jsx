import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getMatches, getNews, getTeams, getPlayers, playerPoints } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { useFavorites } from '../lib/prefs.js'
import MatchCard from '../components/MatchCard.jsx'
import { PitchBackdrop, LivePulseDot } from '../components/RugbyDecor.jsx'
import { initials } from './Players.jsx'

function FavoriteSchoolsSection({ teams, matches }) {
  const { favorites, toggleFavorite } = useFavorites()
  const { divisions, divisionLabel } = useLookups()
  const pinned = favorites.map((id) => teams.find((t) => t.id === id)).filter(Boolean)

  function latestOrNext(schoolName) {
    const key = schoolName.trim().toLowerCase()
    const mine = matches.filter(
      (m) => m.teamA.trim().toLowerCase() === key || m.teamB.trim().toLowerCase() === key,
    )
    return (
      mine.find((m) => m.status === 'live') ||
      mine.find((m) => m.status === 'upcoming') ||
      mine.find((m) => m.status === 'finished') ||
      null
    )
  }

  return (
    <section className="max-w-6xl mx-auto px-5 pt-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-gold text-xl">★</span>
          <h2 className="font-display text-2xl">MY FAVOURITE SCHOOLS</h2>
        </div>
        <select
          value=""
          onChange={(e) => { if (e.target.value) toggleFavorite(e.target.value) }}
          aria-label="Pin a favourite school"
          className="border border-ink/20 rounded px-3 py-1.5 text-sm bg-white"
        >
          <option value="">+ Pin a school…</option>
          {divisions.map((d) => {
            const avail = teams.filter((t) => t.division === d.id && !favorites.includes(t.id))
            if (!avail.length) return null
            return (
              <optgroup key={d.id} label={divisionLabel(d)}>
                {avail.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            )
          })}
        </select>
      </div>

      {pinned.length === 0 ? (
        <p className="text-sm text-ink/60 bg-white border border-ink/10 rounded-lg px-4 py-3">
          Pin your favourite school above (or on any school profile page) to track its record and latest match right here.
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pinned.map((school) => {
            const m = latestOrNext(school.name)
            return (
              <div key={school.id} className="bg-white border border-ink/10 rounded-lg p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg text-cream flex items-center justify-center overflow-hidden shrink-0 font-display"
                    style={{ backgroundColor: school.color || '#173A2E' }}
                  >
                    {school.crest ? (
                      <img src={school.crest} alt="" className="w-full h-full object-cover" />
                    ) : (
                      initials(school.name)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/schools/${school.id}`} className="font-display text-lg leading-tight hover:text-pitch hover:underline truncate block">
                      {school.name}
                    </Link>
                    <p className="text-xs text-ink/60">
                      W {school.wins} · D {school.draws} · L {school.losses} · <strong className="text-pitch">{school.points} pts</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(school.id)}
                    title="Remove from favourites"
                    className="text-gold hover:text-ink/40 text-lg leading-none"
                  >
                    ★
                  </button>
                </div>

                {m ? (
                  <div className="text-xs bg-ink/[0.03] border border-ink/10 rounded px-3 py-2 flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{m.teamA} vs {m.teamB}</span>
                    <span className="shrink-0 font-bold text-pitch">
                      {m.status === 'upcoming' ? (m.kickoff || 'Upcoming') : `${m.scoreA}–${m.scoreB}`}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-ink/50">No matches scheduled yet.</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function Home() {
  const matches = useLiveData(getMatches)
  const news = useLiveData(getNews)
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const { tournaments, ageGroupById, divisions, typeLabel } = useLookups()

  const liveMatches = matches.filter((m) => m.status === 'live')
  const upcomingMatches = matches.filter((m) => m.status === 'upcoming')
  const finishedMatches = matches.filter((m) => m.status === 'finished')
  const heroMatch = liveMatches[0] || upcomingMatches[0] || finishedMatches[0] || null

  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))
  const topScorers = players
    .filter((p) => teamById[p.teamId] && playerPoints(p) > 0)
    .sort((a, b) => playerPoints(b) - playerPoints(a) || (b.tries || 0) - (a.tries || 0))
    .slice(0, 5)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-pitch pitch-turf text-cream">
        <PitchBackdrop />
        <div className="relative z-10 max-w-6xl mx-auto px-5 py-16 md:py-20 grid md:grid-cols-2 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="inline-flex items-center gap-2 text-gold-light font-semibold tracking-wide mb-3">
              {liveMatches.length > 0 && <LivePulseDot />}
              2026 SEASON {liveMatches.length > 0 ? `· ${liveMatches.length} LIVE NOW` : ''}
            </p>
            <h1 className="font-display text-5xl md:text-6xl leading-[1.05] mb-5">
              SCHOOLS RUGBY,
              <br />
              EVERY SCORE, LIVE.
            </h1>
            <p className="text-cream/80 max-w-md mb-8">
              League tables, knockout brackets, player leaderboards, and live
              match updates from schools rugby across Sri Lanka — all in one place.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/matches" className="bg-gold text-ink font-semibold px-5 py-3 rounded hover:bg-gold-light transition-colors">
                Matches &amp; scores
              </Link>
              <Link to="/tournaments" className="border border-cream/40 px-5 py-3 rounded hover:bg-pitch-light transition-colors">
                Tournaments
              </Link>
              <Link to="/teams" className="border border-cream/40 px-5 py-3 rounded hover:bg-pitch-light transition-colors">
                Standings
              </Link>
            </div>
          </motion.div>

          {heroMatch ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <p className="text-xs uppercase tracking-wider text-gold-light font-semibold mb-2">
                {heroMatch.status === 'live'
                  ? 'Featured live match'
                  : heroMatch.status === 'upcoming'
                    ? 'Next match up'
                    : 'Latest result'}
              </p>
              <MatchCard match={heroMatch} variant="hero" />
            </motion.div>
          ) : (
            <div className="bg-pitch-light/40 border border-cream/10 rounded-lg p-8 text-center text-cream/70">
              No matches scheduled yet — check back soon.
            </div>
          )}
        </div>
        <div className="pitch-rule" />
      </section>

      {/* Favourite Schools */}
      <FavoriteSchoolsSection teams={teams} matches={matches} />

      {/* Live / Upcoming / Recent Matches */}
      <section className="max-w-6xl mx-auto px-5 pt-14">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-3xl">
            {liveMatches.length > 0 ? 'LIVE & UPCOMING' : upcomingMatches.length > 0 ? 'UPCOMING & RECENT' : 'LATEST RESULTS'}
          </h2>
          <Link to="/matches" className="text-sm font-semibold text-pitch hover:underline">
            All matches →
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {[...liveMatches, ...upcomingMatches, ...finishedMatches].slice(0, 4).map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
        {matches.length === 0 && <p className="text-ink/50 text-sm">No matches scheduled yet.</p>}
      </section>

      {/* Featured Tournaments + Top Scorers */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="max-w-6xl mx-auto px-5 pt-16 grid lg:grid-cols-5 gap-8"
      >
        <div className="lg:col-span-3">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="font-display text-3xl">TOURNAMENTS</h2>
            <Link to="/tournaments" className="text-sm font-semibold text-pitch hover:underline">
              All tournaments →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {tournaments.slice(0, 4).map((t) => {
              const tm = matches.filter((m) => m.tournamentId === t.id)
              const live = tm.filter((m) => m.status === 'live').length
              const divCount = divisions.filter((d) => d.tournamentId === t.id).length
              const age = ageGroupById[t.ageGroup]?.name
              return (
                <Link
                  key={t.id}
                  to={`/tournaments/${t.id}`}
                  className="bg-white border border-ink/10 rounded-lg p-4 hover:border-pitch hover:shadow-md transition flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-gold">
                      {[age, typeLabel(t.type)].filter(Boolean).join(' · ')}
                    </span>
                    {live > 0 && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-red-600">
                        <span className="live-dot w-2 h-2 rounded-full bg-red-500 inline-block" />
                        {live} LIVE
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-xl leading-tight mb-1">{t.name}</h3>
                  <p className="text-xs text-ink/50 mt-auto">
                    {t.season} · {tm.length} match{tm.length === 1 ? '' : 'es'}
                    {divCount ? ` · ${divCount} division${divCount === 1 ? '' : 's'}` : ''}
                  </p>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="font-display text-3xl">TOP SCORERS</h2>
            <Link to="/leaderboards" className="text-sm font-semibold text-pitch hover:underline">
              Leaderboards →
            </Link>
          </div>
          <div className="bg-white border border-ink/10 rounded-lg divide-y divide-ink/10">
            {topScorers.map((p, i) => {
              const school = teamById[p.teamId]
              return (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="font-display text-lg w-5 text-ink/40">{i + 1}</span>
                  <div className="w-9 h-9 rounded-full bg-pitch text-cream flex items-center justify-center overflow-hidden shrink-0 font-display text-xs">
                    {p.photo ? <img src={p.photo} alt="" className="w-full h-full object-cover" /> : initials(p.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate leading-tight">{p.name}</p>
                    <Link to={`/schools/${school.id}`} className="text-xs text-ink/60 hover:text-pitch hover:underline truncate block">
                      {school.name}
                    </Link>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-xl text-pitch leading-none">{playerPoints(p)}</p>
                    <p className="text-[10px] text-ink/50">{p.tries || 0}T</p>
                  </div>
                </div>
              )
            })}
            {topScorers.length === 0 && (
              <p className="p-4 text-sm text-ink/50">No player stats recorded yet.</p>
            )}
          </div>
        </div>
      </motion.section>

      {/* Latest News */}
      <section className="max-w-6xl mx-auto px-5 py-16">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-3xl">LATEST NEWS</h2>
          <Link to="/news" className="text-sm font-semibold text-pitch hover:underline">
            All news →
          </Link>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {news.slice(0, 2).map((item) => (
            <article key={item.id} className="border-l-4 border-gold pl-4">
              <p className="text-xs text-ink/50 mb-1">{item.date}</p>
              <h3 className="font-semibold text-lg mb-1">{item.title}</h3>
              <p className="text-ink/70 text-sm">{item.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
