import { getAgeGroups, getTournaments, getDivisions, getTeams, TOURNAMENT_TYPES } from './store.js'
import { useLiveData } from './useLiveData.js'

function normSchool(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[.’'`.]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Turns ids into readable names, e.g. "Under 18 · Schools League 2026",
// and provides quick school lookups by id or name.
export function useLookups() {
  const ageGroups = useLiveData(getAgeGroups)
  const tournaments = useLiveData(getTournaments)
  const divisions = useLiveData(getDivisions)
  const teams = useLiveData(getTeams)

  const ageGroupById = Object.fromEntries(ageGroups.map((a) => [a.id, a]))
  const tournamentById = Object.fromEntries(tournaments.map((t) => [t.id, t]))
  const divisionById = Object.fromEntries(divisions.map((d) => [d.id, d]))
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]))

  // Prefer teams that have a crest or custom profile when multiple divisions share a school name
  const teamByNormName = {}
  for (const t of teams) {
    const k = normSchool(t.name)
    const prev = teamByNormName[k]
    if (!prev || (!prev.crest && t.crest) || (prev.color === '#173A2E' && t.color !== '#173A2E')) {
      teamByNormName[k] = t
    }
  }

  function findTeamByName(name) {
    if (!name) return null
    return teamByNormName[normSchool(name)] || null
  }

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
    ageGroups, tournaments, divisions, teams,
    ageGroupById, tournamentById, divisionById, teamById,
    findTeamByName, tournamentLabel, divisionLabel, typeLabel,
  }
}
