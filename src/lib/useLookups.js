import { getAgeGroups, getTournaments, getDivisions, TOURNAMENT_TYPES } from './store.js'
import { useLiveData } from './useLiveData.js'

// Turns ids into readable names, e.g. "Under 18 · Schools League 2026".
export function useLookups() {
  const ageGroups = useLiveData(getAgeGroups)
  const tournaments = useLiveData(getTournaments)
  const divisions = useLiveData(getDivisions)

  const ageGroupById = Object.fromEntries(ageGroups.map((a) => [a.id, a]))
  const tournamentById = Object.fromEntries(tournaments.map((t) => [t.id, t]))
  const divisionById = Object.fromEntries(divisions.map((d) => [d.id, d]))

  function tournamentLabel(t, { withAge = true } = {}) {
    if (!t) return ''
    const age = ageGroupById[t.ageGroup]?.name
    const name = `${t.name}${t.season ? ' ' + t.season : ''}`
    return withAge && age ? `${age} · ${name}` : name
  }

  function divisionLabel(d) {
    if (!d) return ''
    const t = tournamentById[d.tournamentId]
    return t ? `${tournamentLabel(t)} — ${d.name}` : d.name
  }

  function typeLabel(type) {
    return TOURNAMENT_TYPES.find((x) => x.id === type)?.label || type
  }

  return {
    ageGroups, tournaments, divisions,
    ageGroupById, tournamentById, divisionById,
    tournamentLabel, divisionLabel, typeLabel,
  }
}
