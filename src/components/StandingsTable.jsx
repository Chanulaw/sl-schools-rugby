import { Link } from 'react-router-dom'
import SchoolBadge from './SchoolBadge.jsx'

// One standings table (used for a division / pool).
export default function StandingsTable({ title, teams }) {
  const hasExtended = teams.some((t) => (t.pf || 0) > 0 || (t.pa || 0) > 0 || (t.bp || 0) > 0)
  const sorted = [...teams].sort(
    (a, b) => (b.points || 0) - (a.points || 0) || (b.pd || 0) - (a.pd || 0),
  )
  const cols = hasExtended ? 11 : 7

  return (
    <div className="mb-12">
      <h2 className="font-display text-2xl mb-4">{title}</h2>
      <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-pitch text-cream text-left">
            <tr>
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-4 py-3 font-semibold">School</th>
              <th className="px-3 py-3 font-semibold text-center">P</th>
              <th className="px-3 py-3 font-semibold text-center">W</th>
              <th className="px-3 py-3 font-semibold text-center">D</th>
              <th className="px-3 py-3 font-semibold text-center">L</th>
              {hasExtended && (
                <>
                  <th className="px-3 py-3 font-semibold text-center">PF</th>
                  <th className="px-3 py-3 font-semibold text-center">PA</th>
                  <th className="px-3 py-3 font-semibold text-center">PD</th>
                  <th className="px-3 py-3 font-semibold text-center">BP</th>
                </>
              )}
              <th className="px-4 py-3 font-semibold text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((t, i) => {
              const played = (t.wins || 0) + (t.draws || 0) + (t.losses || 0)
              return (
                <tr key={t.id} className={i % 2 ? 'bg-ink/[0.02]' : ''}>
                  <td className="px-4 py-3 text-ink/50 font-semibold border-l-4" style={{ borderLeftColor: t.color || '#173A2E' }}>
                    {i + 1}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    <Link to={`/schools/${t.id}`} className="inline-flex items-center gap-2.5 hover:text-pitch hover:underline">
                      <SchoolBadge school={t} size="sm" />
                      <span>{t.name}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-center text-ink/70">{played}</td>
                  <td className="px-3 py-3 text-center">{t.wins}</td>
                  <td className="px-3 py-3 text-center">{t.draws}</td>
                  <td className="px-3 py-3 text-center">{t.losses}</td>
                  {hasExtended && (
                    <>
                      <td className="px-3 py-3 text-center text-ink/70">{t.pf ?? 0}</td>
                      <td className="px-3 py-3 text-center text-ink/70">{t.pa ?? 0}</td>
                      <td className="px-3 py-3 text-center text-ink/70">{t.pd ?? 0}</td>
                      <td className="px-3 py-3 text-center text-ink/70">{t.bp ?? 0}</td>
                    </>
                  )}
                  <td className="px-4 py-3 text-center font-bold text-pitch">{t.points}</td>
                </tr>
              )
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={cols} className="px-4 py-6 text-center text-ink/50">
                  No teams added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
