import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getMatches, MATCH_EVENT_TYPES } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { downloadScorecardPng, formatShareText } from '../lib/scorecard.js'
import SchoolBadge from '../components/SchoolBadge.jsx'
import { LivePulseDot } from '../components/RugbyDecor.jsx'

const EVENT_BY_ID = Object.fromEntries(MATCH_EVENT_TYPES.map((e) => [e.id, e]))

function StatRow({ label, valA, valB, colorA, colorB }) {
  const total = valA + valB
  const pctA = total > 0 ? Math.round((valA / total) * 100) : 50
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="w-8 text-left">{valA}</span>
        <span className="text-ink/60 uppercase tracking-wider">{label}</span>
        <span className="w-8 text-right">{valB}</span>
      </div>
      <div className="h-2 rounded-full bg-ink/10 overflow-hidden flex">
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${pctA}%`, backgroundColor: total > 0 ? colorA : 'transparent' }}
        />
        <div
          className="h-full flex-1 transition-all duration-300"
          style={{ backgroundColor: total > 0 ? colorB : 'transparent' }}
        />
      </div>
    </div>
  )
}

export default function MatchCentre() {
  const { id } = useParams()
  const matches = useLiveData(getMatches)
  const { tournamentById, divisionById, tournamentLabel, findTeamByName } = useLookups()
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const match = matches.find((m) => m.id === id)
  if (!match) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-24 text-center">
        <p className="text-ink/60 mb-4">That match doesn't exist.</p>
        <Link to="/matches" className="text-pitch font-semibold hover:underline">← All matches</Link>
      </div>
    )
  }

  const tournament = tournamentById[match.tournamentId]
  const division = divisionById[match.division]
  const schoolA = findTeamByName(match.teamA)
  const schoolB = findTeamByName(match.teamB)
  const colorA = schoolA?.color || '#173A2E'
  const colorB = schoolB?.color || '#0E251D'

  const isLive = match.status === 'live'
  const isUpcoming = match.status === 'upcoming'
  const isFinished = match.status === 'finished'

  const tLabel = tournament ? tournamentLabel(tournament) : 'SL Schools Rugby'
  const meta = [division?.name, match.round, match.venue].filter(Boolean).join(' · ')

  const events = [...(Array.isArray(match.events) ? match.events : [])].sort(
    (a, b) => (Number(a.minute) || 0) - (Number(b.minute) || 0),
  )

  const count = (team, type) => events.filter((e) => e.team === team && e.type === type).length

  async function onDownload() {
    setDownloading(true)
    try {
      await downloadScorecardPng({ match, schoolA, schoolB, tournamentLabel: tLabel, meta })
    } finally {
      setDownloading(false)
    }
  }

  async function onCopy() {
    const text = formatShareText({ match, tournamentLabel: tLabel, meta })
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy match summary:', text)
    }
  }

  return (
    <div>
      {/* Broadcast Scoreboard Hero */}
      <section
        className="relative overflow-hidden text-cream pitch-turf"
        style={{
          backgroundColor: '#122B22',
          backgroundImage: `linear-gradient(110deg, ${colorA}E6 0%, #10261EE8 48%, #10261EE8 52%, ${colorB}E6 100%)`,
        }}
      >
        <div className="max-w-5xl mx-auto px-5 py-10 md:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-cream/75 mb-6">
            <Link to="/matches" className="hover:text-cream">← All matches</Link>
            {tournament && (
              <Link to={`/tournaments/${tournament.id}`} className="text-gold-light font-semibold uppercase tracking-wider hover:underline">
                {tLabel}
              </Link>
            )}
          </div>

          {/* Status Pill */}
          <div className="flex justify-center mb-6">
            {isLive && (
              <span className="inline-flex items-center gap-2 bg-red-600 text-white text-xs font-bold px-3.5 py-1 rounded-full shadow">
                <LivePulseDot />
                LIVE · {match.minute}'
              </span>
            )}
            {isFinished && (
              <span className="bg-gold text-ink text-xs font-bold px-3.5 py-1 rounded-full uppercase tracking-wider">
                Full Time
              </span>
            )}
            {isUpcoming && (
              <span className="bg-white/15 text-cream text-xs font-semibold px-3.5 py-1 rounded-full">
                {match.kickoff || 'Upcoming fixture'}
              </span>
            )}
          </div>

          {/* Crest vs Crest Scoreboard */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 md:gap-8">
            <div className="flex flex-col items-center text-center gap-3">
              <SchoolBadge school={schoolA} name={match.teamA} size="lg" className="!w-16 !h-16 sm:!w-20 sm:!h-20 !text-2xl border-2 border-cream/70" />
              {schoolA ? (
                <Link to={`/schools/${schoolA.id}`} className="font-display text-xl sm:text-3xl leading-tight hover:text-gold-light transition-colors">
                  {match.teamA.toUpperCase()}
                </Link>
              ) : (
                <h1 className="font-display text-xl sm:text-3xl leading-tight">{match.teamA.toUpperCase()}</h1>
              )}
            </div>

            <div className="text-center">
              <div className="font-display text-5xl sm:text-7xl tracking-tight leading-none flex items-center gap-2 sm:gap-4">
                <span>{isUpcoming ? '–' : match.scoreA}</span>
                <span className="text-gold-light/60 text-3xl sm:text-5xl">:</span>
                <span>{isUpcoming ? '–' : match.scoreB}</span>
              </div>
            </div>

            <div className="flex flex-col items-center text-center gap-3">
              <SchoolBadge school={schoolB} name={match.teamB} size="lg" className="!w-16 !h-16 sm:!w-20 sm:!h-20 !text-2xl border-2 border-cream/70" />
              {schoolB ? (
                <Link to={`/schools/${schoolB.id}`} className="font-display text-xl sm:text-3xl leading-tight hover:text-gold-light transition-colors">
                  {match.teamB.toUpperCase()}
                </Link>
              ) : (
                <h1 className="font-display text-xl sm:text-3xl leading-tight">{match.teamB.toUpperCase()}</h1>
              )}
            </div>
          </div>

          {/* Match Meta */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-cream/80 mt-6">
            {meta && <span>{meta}</span>}
            {match.referee && <span>Referee: <strong className="text-cream">{match.referee}</strong></span>}
          </div>

          {/* Share / Download Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
            <button
              type="button"
              onClick={onDownload}
              disabled={downloading}
              className="bg-gold text-ink text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gold-light transition-colors disabled:opacity-50"
            >
              {downloading ? 'Generating PNG…' : '⬇ Download Scorecard PNG'}
            </button>
            <button
              type="button"
              onClick={onCopy}
              className="border border-cream/35 text-cream text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              {copied ? '✓ Copied to clipboard!' : 'Share summary (WhatsApp)'}
            </button>
          </div>
        </div>
        <div className="pitch-rule" />
      </section>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-5 py-12 space-y-12">
        {match.summary && (
          <section className="bg-white border-l-4 border-gold rounded-r-lg p-5 shadow-sm">
            <h2 className="font-display text-xl mb-1">MATCH REPORT</h2>
            <p className="text-sm text-ink/75 leading-relaxed">{match.summary}</p>
          </section>
        )}

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Timeline */}
          <section className="lg:col-span-3">
            <h2 className="font-display text-2xl mb-5">MATCH TIMELINE</h2>
            {events.length === 0 ? (
              <p className="text-sm text-ink/50 bg-white border border-ink/10 rounded-lg p-5">
                No match events logged yet. Admins can add tries, conversions, penalties, and cards in the Matches tab.
              </p>
            ) : (
              <div className="relative bg-white border border-ink/10 rounded-xl p-5">
                <div className="absolute left-1/2 top-5 bottom-5 w-px bg-ink/10 -translate-x-1/2" aria-hidden="true" />
                <div className="space-y-4">
                  {events.map((ev, i) => {
                    const info = EVENT_BY_ID[ev.type] || { label: ev.type, short: ev.type, badge: 'bg-ink/10 text-ink', points: 0 }
                    const isA = ev.team === 'A'
                    return (
                      <motion.div
                        key={ev.id || i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm"
                      >
                        <div className={`text-right ${isA ? '' : 'opacity-0 pointer-events-none'}`}>
                          {isA && (
                            <div className="inline-flex flex-col items-end">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${info.badge}`}>
                                {info.label}{info.points ? ` (+${info.points})` : ''}
                              </span>
                              {ev.player && <span className="font-semibold text-xs mt-0.5">{ev.player}</span>}
                            </div>
                          )}
                        </div>

                        <span className="relative z-10 w-10 h-7 rounded-full bg-pitch text-cream font-display text-xs flex items-center justify-center shadow">
                          {ev.minute}'
                        </span>

                        <div className={`text-left ${!isA ? '' : 'opacity-0 pointer-events-none'}`}>
                          {!isA && (
                            <div className="inline-flex flex-col items-start">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${info.badge}`}>
                                {info.label}{info.points ? ` (+${info.points})` : ''}
                              </span>
                              {ev.player && <span className="font-semibold text-xs mt-0.5">{ev.player}</span>}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Breakdown & Quick Links */}
          <aside className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-2xl">SCORING BREAKDOWN</h2>
              <div className="flex items-center justify-between text-xs font-bold pb-2 border-b border-ink/10">
                <span className="truncate max-w-[45%]">{match.teamA}</span>
                <span className="truncate max-w-[45%] text-right">{match.teamB}</span>
              </div>
              <StatRow label="Tries" valA={count('A', 'try')} valB={count('B', 'try')} colorA={colorA} colorB={colorB} />
              <StatRow label="Conversions" valA={count('A', 'conversion')} valB={count('B', 'conversion')} colorA={colorA} colorB={colorB} />
              <StatRow label="Penalties" valA={count('A', 'penalty')} valB={count('B', 'penalty')} colorA={colorA} colorB={colorB} />
              <StatRow label="Drop Goals" valA={count('A', 'drop_goal')} valB={count('B', 'drop_goal')} colorA={colorA} colorB={colorB} />
              <StatRow label="Yellow Cards" valA={count('A', 'yellow_card')} valB={count('B', 'yellow_card')} colorA="#EAB308" colorB="#EAB308" />
              <StatRow label="Red Cards" valA={count('A', 'red_card')} valB={count('B', 'red_card')} colorA="#DC2626" colorB="#DC2626" />
            </div>

            {(schoolA || schoolB) && (
              <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-3">
                <h2 className="font-display text-xl">STARTING XV &amp; SQUADS</h2>
                <div className="space-y-2">
                  {[schoolA, schoolB].filter(Boolean).map((s) => (
                    <Link
                      key={s.id}
                      to={`/schools/${s.id}`}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-ink/10 hover:border-pitch transition-colors text-sm"
                    >
                      <span className="flex items-center gap-2.5 font-semibold">
                        <SchoolBadge school={s} size="sm" />
                        {s.name}
                      </span>
                      <span className="text-xs text-pitch font-semibold">Starting XV →</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
