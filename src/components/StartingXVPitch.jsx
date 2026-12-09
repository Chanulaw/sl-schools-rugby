import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { playerPoints } from '../lib/store.js'
import { initials } from '../pages/Players.jsx'

// Standard Rugby Union Starting XV layout (x%, y% on a vertical pitch)
const XV_SLOTS = [
  // Front Row
  { num: 1, short: 'LHP', position: 'Loosehead Prop', x: 24, y: 12 },
  { num: 2, short: 'HK', position: 'Hooker', x: 50, y: 10 },
  { num: 3, short: 'THP', position: 'Tighthead Prop', x: 76, y: 12 },
  // Second Row
  { num: 4, short: 'LK', position: 'Lock', x: 37, y: 24 },
  { num: 5, short: 'LK', position: 'Lock', x: 63, y: 24 },
  // Back Row
  { num: 6, short: 'BF', position: 'Blindside Flanker', x: 20, y: 36 },
  { num: 8, short: 'N8', position: 'Number 8', x: 50, y: 38 },
  { num: 7, short: 'OF', position: 'Openside Flanker', x: 80, y: 36 },
  // Halfbacks
  { num: 9, short: 'SH', position: 'Scrum-half', x: 34, y: 52 },
  { num: 10, short: 'FH', position: 'Fly-half', x: 58, y: 56 },
  // Centres
  { num: 12, short: 'IC', position: 'Inside Centre', x: 42, y: 69 },
  { num: 13, short: 'OC', position: 'Outside Centre', x: 66, y: 72 },
  // Back Three
  { num: 11, short: 'LW', position: 'Wing', x: 15, y: 78 },
  { num: 14, short: 'RW', position: 'Wing', x: 85, y: 78 },
  { num: 15, short: 'FB', position: 'Fullback', x: 50, y: 89 },
]

function assignSquadToPitch(squad) {
  const used = new Set()
  const bySlot = {}

  // Pass 1: exact jersey number match (1-15)
  for (const slot of XV_SLOTS) {
    const hit = squad.find((p) => !used.has(p.id) && Number(p.number) === slot.num)
    if (hit) {
      bySlot[slot.num] = hit
      used.add(hit.id)
    }
  }

  // Pass 2: fallback by position for players without a 1-15 jersey number
  for (const slot of XV_SLOTS) {
    if (bySlot[slot.num]) continue
    const hit = squad.find(
      (p) =>
        !used.has(p.id) &&
        !(Number(p.number) >= 16) &&
        (p.position || '').toLowerCase() === slot.position.toLowerCase(),
    )
    if (hit) {
      bySlot[slot.num] = hit
      used.add(hit.id)
    }
  }

  const bench = squad
    .filter((p) => !used.has(p.id))
    .sort((a, b) => (Number(a.number) || 99) - (Number(b.number) || 99))

  return { bySlot, bench }
}

function shortName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/)
  if (parts.length <= 1) return parts[0] || ''
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`
}

function PlayerSpotlightModal({ player, school, onClose }) {
  if (!player) return null
  const pts = playerPoints(player)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 12, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        className="bg-white rounded-xl border border-ink/15 shadow-2xl max-w-md w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative p-5 text-cream flex items-center gap-4"
          style={{ backgroundColor: school.color || '#173A2E' }}
        >
          <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-gold flex items-center justify-center overflow-hidden shrink-0 font-display text-2xl">
            {player.photo ? (
              <img src={player.photo} alt={player.name} className="w-full h-full object-cover" />
            ) : (
              initials(player.name)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {player.number !== '' && player.number != null && (
                <span className="bg-gold text-ink font-display text-sm px-2 py-0.5 rounded">
                  #{player.number}
                </span>
              )}
              {player.captain && (
                <span className="bg-ink text-gold text-[10px] font-bold px-2 py-0.5 rounded tracking-wider">
                  CAPTAIN
                </span>
              )}
            </div>
            <h3 className="font-display text-2xl leading-tight mt-1 truncate">{player.name}</h3>
            <p className="text-xs text-cream/80">{player.position} · {school.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="self-start text-cream/70 hover:text-cream text-xl leading-none px-1"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-4">
          <dl className="grid grid-cols-4 gap-2 text-center text-xs bg-gold/10 rounded-lg p-3">
            <div>
              <dt className="text-ink/50">Matches</dt>
              <dd className="font-display text-xl">{player.matches || 0}</dd>
            </div>
            <div>
              <dt className="text-ink/50">Tries</dt>
              <dd className="font-display text-xl">{player.tries || 0}</dd>
            </div>
            <div>
              <dt className="text-ink/50">Kicks</dt>
              <dd className="font-display text-xl">
                {(player.conversions || 0) + (player.penalties || 0) + (player.dropGoals || 0)}
              </dd>
            </div>
            <div>
              <dt className="text-ink/50">Points</dt>
              <dd className="font-display text-xl text-pitch">{pts}</dd>
            </div>
          </dl>

          <dl className="grid grid-cols-3 gap-2 text-center text-xs border-t border-ink/10 pt-3">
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

          {player.bio && <p className="text-sm text-ink/70 leading-relaxed">{player.bio}</p>}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function StartingXVPitch({ school, squad }) {
  const [selected, setSelected] = useState(null)
  const { bySlot, bench } = assignSquadToPitch(squad)
  const filledCount = Object.keys(bySlot).length
  const jerseyColor = school.color || '#173A2E'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-ink/60">
          Showing <strong>{filledCount}</strong> of <strong>15</strong> starting positions — tap any player jersey to inspect their stats.
        </p>
        <div className="flex items-center gap-3 text-xs text-ink/60">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-gold inline-block" /> Captain
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-dashed border-ink/40 inline-block" /> Open slot
          </span>
        </div>
      </div>

      {/* Vertical Rugby Pitch */}
      <div className="relative mx-auto max-w-2xl aspect-[3/4] sm:aspect-[4/4.6] rounded-2xl overflow-hidden border-2 border-pitch-dark shadow-xl bg-[#1C4D39] select-none">
        {/* Mowed grass bands */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.12) 10%, transparent 10%, transparent 20%)',
          }}
        />

        {/* Chalk pitch markings */}
        <svg viewBox="0 0 400 500" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          {/* Touchlines & Dead-ball border */}
          <rect x="18" y="16" width="364" height="468" fill="none" stroke="rgba(244,240,228,0.45)" strokeWidth="2" />
          {/* Top try line + 22m line */}
          <line x1="18" y1="42" x2="382" y2="42" stroke="rgba(244,240,228,0.5)" strokeWidth="2" />
          <line x1="18" y1="120" x2="382" y2="120" stroke="rgba(244,240,228,0.32)" strokeWidth="1.5" strokeDasharray="8 6" />
          {/* Halfway line + center spot */}
          <line x1="18" y1="250" x2="382" y2="250" stroke="rgba(244,240,228,0.5)" strokeWidth="2" />
          <circle cx="200" cy="250" r="34" fill="none" stroke="rgba(244,240,228,0.3)" strokeWidth="1.5" />
          <circle cx="200" cy="250" r="3" fill="rgba(244,240,228,0.6)" />
          {/* Bottom 22m line + try line */}
          <line x1="18" y1="380" x2="382" y2="380" stroke="rgba(244,240,228,0.32)" strokeWidth="1.5" strokeDasharray="8 6" />
          <line x1="18" y1="458" x2="382" y2="458" stroke="rgba(244,240,228,0.5)" strokeWidth="2" />
          {/* H-post markers on try lines */}
          <path d="M185 42V26 M215 42V26 M185 34H215" stroke="#E3B94F" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M185 458V474 M215 458V474 M185 466H215" stroke="#E3B94F" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>

        {/* Subtle zone labels */}
        <span className="absolute top-2.5 left-6 text-[10px] font-bold tracking-widest uppercase text-cream/40">
          Forwards (1–8)
        </span>
        <span className="absolute bottom-2.5 right-6 text-[10px] font-bold tracking-widest uppercase text-cream/40">
          Backs (9–15)
        </span>

        {/* Starting XV Jersey Nodes */}
        {XV_SLOTS.map((slot, idx) => {
          const player = bySlot[slot.num]
          return (
            <motion.button
              key={slot.num}
              type="button"
              disabled={!player}
              onClick={() => player && setSelected(player)}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.03, type: 'spring', stiffness: 340, damping: 22 }}
              whileHover={player ? { scale: 1.12, zIndex: 20 } : undefined}
              whileTap={player ? { scale: 0.96 } : undefined}
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group ${
                player ? 'cursor-pointer' : 'cursor-default opacity-60'
              }`}
              title={player ? `${player.name} (#${slot.num} ${slot.position})` : `#${slot.num} ${slot.position} (open)`}
            >
              <div
                className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center shadow-lg transition-transform ${
                  player
                    ? player.captain
                      ? 'ring-2 ring-gold ring-offset-2 ring-offset-[#1C4D39]'
                      : 'border-2 border-cream/85'
                    : 'border-2 border-dashed border-cream/45 bg-black/20'
                }`}
                style={player ? { backgroundColor: jerseyColor } : undefined}
              >
                {player?.photo ? (
                  <img src={player.photo} alt={player.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="font-display text-lg sm:text-xl text-cream leading-none">
                    {slot.num}
                  </span>
                )}
                {player?.photo && (
                  <span className="absolute -bottom-1 -right-1 bg-gold text-ink font-display text-[11px] w-5 h-5 rounded-full flex items-center justify-center shadow">
                    {slot.num}
                  </span>
                )}
                {player?.captain && (
                  <span className="absolute -top-1.5 -left-1.5 bg-gold text-ink text-[9px] font-black px-1 rounded shadow">
                    C
                  </span>
                )}
              </div>

              <span
                className={`mt-1 px-2 py-0.5 rounded text-[10px] sm:text-[11px] leading-tight whitespace-nowrap max-w-[104px] truncate shadow ${
                  player
                    ? 'bg-ink/85 text-cream font-semibold group-hover:bg-gold group-hover:text-ink transition-colors'
                    : 'bg-black/35 text-cream/65'
                }`}
              >
                {player ? shortName(player.name) : slot.short}
              </span>
            </motion.button>
          )
        })}
      </div>

      {/* Bench / Replacements */}
      {bench.length > 0 && (
        <div className="max-w-2xl mx-auto bg-white border border-ink/10 rounded-xl p-4">
          <p className="font-display text-lg mb-3">REPLACEMENTS &amp; EXTENDED SQUAD ({bench.length})</p>
          <div className="flex flex-wrap gap-2">
            {bench.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p)}
                className="flex items-center gap-2 border border-ink/15 hover:border-pitch rounded-full pl-1.5 pr-3 py-1 text-xs transition-colors"
              >
                <span
                  className="w-6 h-6 rounded-full text-cream font-display text-xs flex items-center justify-center"
                  style={{ backgroundColor: jerseyColor }}
                >
                  {p.number || '–'}
                </span>
                <span className="font-semibold">{p.name}</span>
                <span className="text-ink/50">{p.position}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <PlayerSpotlightModal
            player={selected}
            school={school}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
