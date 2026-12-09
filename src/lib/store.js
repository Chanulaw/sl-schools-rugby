// ---------------------------------------------------------------------------
// Data layer for the site — backed by Supabase PostgreSQL + Realtime.
//
// Components keep a simple synchronous API (getTeams / saveTeams / etc.) and
// subscribe via `useLiveData`. Under the hood:
//   - On load, all 7 tables are fetched from Supabase and cached locally.
//   - Supabase Realtime pushes live changes from any admin to every visitor.
//   - Admin writes update the UI optimistically and flush diffs (upserts &
//     deletes in foreign-key order) to Supabase automatically.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase.js'

const KEYS = {
  ageGroups: 'rugby_age_groups',
  tournaments: 'rugby_tournaments',
  divisions: 'rugby_divisions',
  teams: 'rugby_teams',
  players: 'rugby_players',
  matches: 'rugby_matches',
  news: 'rugby_news',
}

export const DATA_EVENT = 'rugby-data-changed'
const SYNC_EVENT = 'rugby-sync-status'

export const TOURNAMENT_TYPES = [
  { id: 'league', label: 'League' },
  { id: 'knockout', label: 'Knockout cup' },
  { id: 'sevens', label: 'Sevens' },
]

export const ROUNDS = [
  'Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5',
  'Pool', 'Round of 16', 'Quarter-final', 'Semi-final', 'Third place', 'Final',
]

export const KNOCKOUT_ORDER = ['Round of 16', 'Quarter-final', 'Semi-final', 'Third place', 'Final']

export const MATCH_EVENT_TYPES = [
  { id: 'try', label: 'Try', short: 'TRY', points: 5, badge: 'bg-pitch text-cream' },
  { id: 'conversion', label: 'Conversion', short: 'CONV', points: 2, badge: 'bg-gold text-ink' },
  { id: 'penalty', label: 'Penalty', short: 'PEN', points: 3, badge: 'bg-gold/80 text-ink' },
  { id: 'drop_goal', label: 'Drop Goal', short: 'DG', points: 3, badge: 'bg-pitch-light text-cream' },
  { id: 'yellow_card', label: 'Yellow Card', short: 'YC', points: 0, badge: 'bg-yellow-300 text-yellow-950' },
  { id: 'red_card', label: 'Red Card', short: 'RC', points: 0, badge: 'bg-red-600 text-white' },
]

export const POSITIONS = [
  'Loosehead Prop', 'Hooker', 'Tighthead Prop', 'Lock', 'Blindside Flanker',
  'Openside Flanker', 'Number 8', 'Scrum-half', 'Fly-half', 'Inside Centre',
  'Outside Centre', 'Wing', 'Fullback',
]

export const EMPTY_SCHOOL_PROFILE = {
  crest: '',
  color: '#173A2E',
  city: '',
  ground: '',
  coach: '',
  founded: '',
  about: '',
}

export const EMPTY_PLAYER_STATS = {
  matches: 0,
  tries: 0,
  conversions: 0,
  penalties: 0,
  dropGoals: 0,
  yellowCards: 0,
  redCards: 0,
}

export function playerPoints(p) {
  return (
    (Number(p.tries) || 0) * 5 +
    (Number(p.conversions) || 0) * 2 +
    (Number(p.penalties) || 0) * 3 +
    (Number(p.dropGoals) || 0) * 3
  )
}

// --- Row mappers (JS camelCase <-> Postgres snake_case) --------------------

const intOrNull = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v))
const intOrZero = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)

const TABLES = {
  ageGroups: {
    table: 'age_groups',
    orderBy: 'sort_order',
    fromDb: (r) => ({ id: r.id, name: r.name }),
    toDb: (x, i) => ({ id: x.id, name: x.name || '', sort_order: i + 1 }),
  },
  tournaments: {
    table: 'tournaments',
    orderBy: 'sort_order',
    fromDb: (r) => ({ id: r.id, name: r.name, season: r.season || '', ageGroup: r.age_group, type: r.type || 'league' }),
    toDb: (x, i) => ({ id: x.id, name: x.name || '', season: x.season || '', age_group: x.ageGroup, type: x.type || 'league', sort_order: i + 1 }),
  },
  divisions: {
    table: 'divisions',
    orderBy: 'sort_order',
    fromDb: (r) => ({ id: r.id, name: r.name, tournamentId: r.tournament_id }),
    toDb: (x, i) => ({ id: x.id, name: x.name || '', tournament_id: x.tournamentId, sort_order: i + 1 }),
  },
  teams: {
    table: 'teams',
    orderBy: 'points',
    ascending: false,
    fromDb: (r) => ({
      ...EMPTY_SCHOOL_PROFILE,
      id: r.id, name: r.name, division: r.division,
      wins: r.wins ?? 0, losses: r.losses ?? 0, draws: r.draws ?? 0, points: r.points ?? 0,
      pf: r.pf ?? 0, pa: r.pa ?? 0, pd: r.pd ?? 0, bp: r.bp ?? 0,
      crest: r.crest || '', color: r.color || '#173A2E', city: r.city || '',
      ground: r.ground || '', coach: r.coach || '', founded: r.founded || '', about: r.about || '',
    }),
    toDb: (x) => ({
      id: x.id, name: x.name || '', division: x.division,
      wins: intOrZero(x.wins), losses: intOrZero(x.losses), draws: intOrZero(x.draws), points: intOrZero(x.points),
      pf: intOrZero(x.pf), pa: intOrZero(x.pa), pd: intOrZero(x.pd), bp: intOrZero(x.bp),
      crest: x.crest || '', color: x.color || '#173A2E', city: x.city || '',
      ground: x.ground || '', coach: x.coach || '', founded: x.founded || '', about: x.about || '',
    }),
  },
  players: {
    table: 'players',
    orderBy: 'name',
    fromDb: (r) => ({
      ...EMPTY_PLAYER_STATS,
      id: r.id, teamId: r.team_id, name: r.name,
      number: r.number ?? '', position: r.position || '', grade: r.grade || '',
      height: r.height ?? '', weight: r.weight ?? '', photo: r.photo || '',
      captain: Boolean(r.captain), bio: r.bio || '',
      matches: r.matches ?? 0, tries: r.tries ?? 0, conversions: r.conversions ?? 0,
      penalties: r.penalties ?? 0, dropGoals: r.drop_goals ?? 0,
      yellowCards: r.yellow_cards ?? 0, redCards: r.red_cards ?? 0,
    }),
    toDb: (x) => ({
      id: x.id, team_id: x.teamId, name: x.name || '',
      number: intOrNull(x.number), position: x.position || '', grade: x.grade || '',
      height: intOrNull(x.height), weight: intOrNull(x.weight), photo: x.photo || '',
      captain: Boolean(x.captain), bio: x.bio || '',
      matches: intOrZero(x.matches), tries: intOrZero(x.tries), conversions: intOrZero(x.conversions),
      penalties: intOrZero(x.penalties), drop_goals: intOrZero(x.dropGoals),
      yellow_cards: intOrZero(x.yellowCards), red_cards: intOrZero(x.redCards),
    }),
  },
  matches: {
    table: 'matches',
    orderBy: 'sort_order',
    fromDb: (r) => ({
      id: r.id, tournamentId: r.tournament_id, division: r.division || '', round: r.round || '',
      teamA: r.team_a || '', teamB: r.team_b || '',
      scoreA: r.score_a ?? 0, scoreB: r.score_b ?? 0,
      status: r.status || 'upcoming', minute: r.minute ?? 0,
      venue: r.venue || '', kickoff: r.kickoff || '',
      referee: r.referee || '', summary: r.summary || '',
      events: Array.isArray(r.events) ? r.events : [],
    }),
    toDb: (x, i) => ({
      id: x.id, tournament_id: x.tournamentId, division: x.division || '', round: x.round || '',
      team_a: x.teamA || '', team_b: x.teamB || '',
      score_a: intOrZero(x.scoreA), score_b: intOrZero(x.scoreB),
      status: x.status || 'upcoming', minute: intOrZero(x.minute),
      venue: x.venue || '', kickoff: x.kickoff || '',
      referee: x.referee || '', summary: x.summary || '',
      events: Array.isArray(x.events) ? x.events : [],
      sort_order: i + 1,
    }),
  },
  news: {
    table: 'news',
    orderBy: 'date',
    ascending: false,
    fromDb: (r) => ({ id: r.id, title: r.title, summary: r.summary || '', date: r.date || '' }),
    toDb: (x) => ({ id: x.id, title: x.title || '', summary: x.summary || '', date: x.date || '' }),
  },
}

const PARENT_FIRST = ['ageGroups', 'tournaments', 'divisions', 'teams', 'players', 'matches', 'news']
const CHILD_FIRST = [...PARENT_FIRST].reverse()

// --- Local cache + Supabase sync engine ------------------------------------

const memory = {}
const serverIds = {} // tracks IDs known to exist on Supabase so we know what to delete
const dirtyKeys = new Set()
let flushTimer = null
let flushing = false

let syncStatus = {
  state: isSupabaseConfigured ? 'loading' : 'local',
  error: '',
}

function setSyncStatus(state, error = '') {
  syncStatus = { state, error }
  window.dispatchEvent(new Event(SYNC_EVENT))
}

export function useSyncStatus() {
  const [status, setStatus] = useState(() => syncStatus)
  useEffect(() => {
    const refresh = () => setStatus(syncStatus)
    window.addEventListener(SYNC_EVENT, refresh)
    refresh()
    return () => window.removeEventListener(SYNC_EVENT, refresh)
  }, [])
  return status
}

function readCache(storeKey) {
  if (memory[storeKey]) return memory[storeKey]
  try {
    const raw = localStorage.getItem(KEYS[storeKey])
    const parsed = raw ? JSON.parse(raw) : []
    memory[storeKey] = Array.isArray(parsed) ? parsed : []
  } catch {
    memory[storeKey] = []
  }
  return memory[storeKey]
}

function setCache(storeKey, list) {
  memory[storeKey] = list
  try {
    localStorage.setItem(KEYS[storeKey], JSON.stringify(list))
  } catch {
    // Ignore localStorage quota errors when Supabase is the primary store
  }
  window.dispatchEvent(new CustomEvent(DATA_EVENT, { detail: KEYS[storeKey] }))
}

async function fetchTable(storeKey) {
  const cfg = TABLES[storeKey]
  let q = supabase.from(cfg.table).select('*')
  if (cfg.orderBy) q = q.order(cfg.orderBy, { ascending: cfg.ascending !== false })
  const { data, error } = await q
  if (error) throw error
  const mapped = (data || []).map(cfg.fromDb)
  serverIds[storeKey] = new Set(mapped.map((r) => r.id))
  setCache(storeKey, mapped)
}

export async function refreshFromSupabase() {
  if (!isSupabaseConfigured) return
  try {
    await Promise.all(PARENT_FIRST.map(fetchTable))
    setSyncStatus('saved')
  } catch (err) {
    setSyncStatus('error', err.message || 'Could not load data from Supabase.')
  }
}

async function flushDirty() {
  if (!isSupabaseConfigured || flushing || dirtyKeys.size === 0) return
  flushing = true
  const batch = new Set(dirtyKeys)
  dirtyKeys.clear()
  setSyncStatus('saving')

  try {
    // 1. Upserts in parent-before-child order so foreign keys always exist
    for (const key of PARENT_FIRST) {
      if (!batch.has(key)) continue
      const cfg = TABLES[key]
      const list = readCache(key)
      if (list.length > 0) {
        const rows = list.map(cfg.toDb)
        const { error } = await supabase.from(cfg.table).upsert(rows, { onConflict: 'id' })
        if (error) throw error
      }
    }

    // 2. Deletes in child-before-parent order
    for (const key of CHILD_FIRST) {
      if (!batch.has(key)) continue
      const cfg = TABLES[key]
      const list = readCache(key)
      const currentIds = new Set(list.map((r) => r.id))
      const prevIds = serverIds[key] || new Set()
      const removed = [...prevIds].filter((id) => !currentIds.has(id))
      if (removed.length > 0) {
        const { error } = await supabase.from(cfg.table).delete().in('id', removed)
        if (error) throw error
      }
      serverIds[key] = currentIds
    }

    setSyncStatus('saved')
  } catch (err) {
    // Re-mark dirty so a later retry can succeed
    batch.forEach((k) => dirtyKeys.add(k))
    setSyncStatus('error', err.message || 'Could not save to Supabase.')
  } finally {
    flushing = false
    if (dirtyKeys.size > 0 && syncStatus.state !== 'error') {
      scheduleFlush()
    }
  }
}

function scheduleFlush() {
  if (!isSupabaseConfigured) return
  clearTimeout(flushTimer)
  flushTimer = setTimeout(flushDirty, 250)
}

function writeStore(storeKey, list) {
  setCache(storeKey, list)
  if (isSupabaseConfigured) {
    dirtyKeys.add(storeKey)
    setSyncStatus('saving')
    scheduleFlush()
  }
}

// Start initial load + Realtime subscription once on app boot
if (isSupabaseConfigured) {
  refreshFromSupabase()

  const tableToKey = Object.fromEntries(
    Object.entries(TABLES).map(([k, cfg]) => [cfg.table, k]),
  )

  supabase
    .channel('rugby-live')
    .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
      const key = tableToKey[payload.table]
      if (key && !dirtyKeys.has(key) && !flushing) {
        fetchTable(key).catch(() => {})
      }
    })
    .subscribe()
}

// --- Public getters & setters (same API as before) -------------------------

export const getAgeGroups = () => readCache('ageGroups')
export const saveAgeGroups = (v) => writeStore('ageGroups', v)

export const getTournaments = () => readCache('tournaments')
export const saveTournaments = (v) => writeStore('tournaments', v)

export const getDivisions = () => readCache('divisions')
export const saveDivisions = (v) => writeStore('divisions', v)

export const getTeams = () => readCache('teams')
export const saveTeams = (v) => writeStore('teams', v)

export const getPlayers = () => readCache('players')
export const savePlayers = (v) => writeStore('players', v)

export const getMatches = () => readCache('matches')
export const saveMatches = (v) => writeStore('matches', v)

export const getNews = () => readCache('news')
export const saveNews = (v) => writeStore('news', v)

// --- Cascading deletes -----------------------------------------------------

export function deleteTeams(teamIds) {
  saveTeams(getTeams().filter((t) => !teamIds.includes(t.id)))
  savePlayers(getPlayers().filter((p) => !teamIds.includes(p.teamId)))
}

export function deleteDivisions(divisionIds) {
  deleteTeams(getTeams().filter((t) => divisionIds.includes(t.division)).map((t) => t.id))
  saveDivisions(getDivisions().filter((d) => !divisionIds.includes(d.id)))
}

export function deleteTournament(tournamentId) {
  deleteDivisions(getDivisions().filter((d) => d.tournamentId === tournamentId).map((d) => d.id))
  saveMatches(getMatches().filter((m) => m.tournamentId !== tournamentId))
  saveTournaments(getTournaments().filter((t) => t.id !== tournamentId))
}

// --- Full league backup & restore ------------------------------------------

export function exportAllData() {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    ageGroups: getAgeGroups(),
    tournaments: getTournaments(),
    divisions: getDivisions(),
    teams: getTeams(),
    players: getPlayers(),
    matches: getMatches(),
    news: getNews(),
  }
}

export function importAllData(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('Invalid backup file.')
  }
  const required = ['ageGroups', 'tournaments', 'divisions', 'teams', 'players', 'matches', 'news']
  for (const key of required) {
    if (!Array.isArray(snapshot[key])) {
      throw new Error(`Backup file is missing "${key}" list.`)
    }
  }
  saveAgeGroups(snapshot.ageGroups)
  saveTournaments(snapshot.tournaments)
  saveDivisions(snapshot.divisions)
  saveTeams(snapshot.teams)
  savePlayers(snapshot.players)
  saveMatches(snapshot.matches)
  saveNews(snapshot.news)
}
