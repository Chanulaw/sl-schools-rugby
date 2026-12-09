import {
  getTournaments, saveTournaments,
  getDivisions, saveDivisions,
  getTeams, saveTeams,
  getMatches, saveMatches,
  EMPTY_SCHOOL_PROFILE,
} from './store.js'

export const THEPAPARE_SOURCE_URL = 'https://www.thepapare.com/schoolsrugby/fixtures-results/'
export const THEPAPARE_PROXY_URL = '/api/thepapare/schoolsrugby/fixtures-results/'

const SYNC_META_KEY = 'rugby_thepapare_sync'

function slug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function cleanText(text) {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Normalise minor punctuation differences between tables and fixture cards
// (e.g. "St Peter's College" vs "St. Peter’s College") for matching.
function schoolKey(name) {
  return cleanText(name)
    .toLowerCase()
    .replace(/[.’'`.]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Parses a line like "Trinity College – 43" or "Trinity College"
function parseTeamScoreLine(line) {
  const cleaned = cleanText(line)
  const m = cleaned.match(/^(.+?)\s*[-–—]\s*(\d+)\s*$/)
  if (m) {
    return { name: cleanText(m[1]), score: Number(m[2]), hasScore: true }
  }
  return { name: cleaned, score: 0, hasScore: false }
}

// Extracts clean lines from a WordPress text-column block
function extractLines(el) {
  const clone = el.cloneNode(true)
  clone.querySelectorAll('script, style').forEach((n) => n.remove())
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  clone.querySelectorAll('p, div, li').forEach((blk) => {
    blk.prepend('\n')
    blk.append('\n')
  })
  return (clone.textContent || '')
    .split('\n')
    .map(cleanText)
    .filter(Boolean)
}

function detectSectionKey(sectionTitle) {
  const s = sectionTitle.toLowerCase()
  if (s.includes('knockout')) return 'knockout'
  if (s.includes('2nd round')) return 'round2'
  if (s.includes('1st round')) return 'round1'
  return 'round2'
}

// Walks backwards in DOM from a <table> to find its short heading (e.g. "Cup", "Plate", "Group 1A")
function findTableHeading(tableEl) {
  let node = tableEl
  const stop = tableEl.ownerDocument?.body
  while (node && node !== stop) {
    let prev = node.previousElementSibling
    while (prev) {
      if (prev.classList?.contains('vc_message_box') || prev.tagName === 'TABLE') return ''
      const text = cleanText(prev.textContent)
      if (text && text.length <= 40 && !/points table/i.test(text)) {
        return text
      }
      prev = prev.previousElementSibling
    }
    node = node.parentElement
  }
  return ''
}

export function parseThePapareHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const pageTitle = cleanText(doc.querySelector('title')?.textContent || '')
  const yearMatch = pageTitle.match(/\b(20\d{2})\b/)
  const season = yearMatch ? yearMatch[1] : String(new Date().getFullYear())

  const standingsTables = []
  const fixtures = []
  let currentSection = ''

  const nodes = doc.querySelectorAll('.vc_message_box, table.da-lt-table, .vc_tta-panel')

  nodes.forEach((node) => {
    if (node.classList.contains('vc_message_box')) {
      const txt = cleanText(node.querySelector('p')?.textContent || node.textContent)
      if (txt) currentSection = txt
      return
    }

    if (node.matches('table.da-lt-table')) {
      const rows = [...node.querySelectorAll('tr')]
      if (rows.length < 2) return
      const headers = [...rows[0].querySelectorAll('th, td')].map((c) => cleanText(c.textContent).toLowerCase())
      const idxSchool = headers.findIndex((h) => h.includes('school') || h.includes('team'))
      if (idxSchool === -1) return

      const idxW = headers.indexOf('w')
      const idxD = headers.indexOf('d')
      const idxL = headers.indexOf('l')
      const idxP = headers.indexOf('p')
      const idxPF = headers.indexOf('pf')
      const idxPA = headers.indexOf('pa')
      const idxPD = headers.indexOf('pd')
      const idxBP = headers.indexOf('bp')
      const idxTP = headers.indexOf('tp')

      const sectionKey = detectSectionKey(currentSection)
      const divisionName = findTableHeading(node) || `Division ${standingsTables.length + 1}`

      const teams = rows
        .slice(1)
        .map((tr) => {
          const cells = [...tr.querySelectorAll('td, th')].map((c) => cleanText(c.textContent))
          const name = cells[idxSchool]
          if (!name) return null
          return {
            name,
            played: idxP >= 0 ? Number(cells[idxP]) || 0 : 0,
            wins: idxW >= 0 ? Number(cells[idxW]) || 0 : 0,
            draws: idxD >= 0 ? Number(cells[idxD]) || 0 : 0,
            losses: idxL >= 0 ? Number(cells[idxL]) || 0 : 0,
            pf: idxPF >= 0 ? Number(cells[idxPF]) || 0 : 0,
            pa: idxPA >= 0 ? Number(cells[idxPA]) || 0 : 0,
            pd: idxPD >= 0 ? Number(cells[idxPD]) || 0 : 0,
            bp: idxBP >= 0 ? Number(cells[idxBP]) || 0 : 0,
            points: idxTP >= 0 ? Number(cells[idxTP]) || 0 : 0,
          }
        })
        .filter(Boolean)

      if (teams.length > 0) {
        standingsTables.push({ sectionKey, divisionName, teams })
      }
      return
    }

    if (node.classList.contains('vc_tta-panel')) {
      const panelTitle = cleanText(node.querySelector('.vc_tta-title-text')?.textContent || '')
      const sectionKey = detectSectionKey(currentSection)
      const body = node.querySelector('.vc_tta-panel-body')
      if (!body) return

      const blocks = [...body.querySelectorAll('.wpb_text_column .wpb_wrapper')]
      const panelMatches = []

      blocks.forEach((blk) => {
        const lines = extractLines(blk)
        if (lines.length < 3) return
        // Match cards always start with a date like "04-June-2026" or "11-Mar-2026 – President's Trophy"
        const dateMatch = lines[0].match(/^(\d{1,2}-[A-Za-z]{3,9}-\d{4})(?:\s*[-–—]\s*(.+))?$/)
        if (!dateMatch) return

        const dateStr = dateMatch[1]
        const headerNote = cleanText(dateMatch[2] || '')
        const sideA = parseTeamScoreLine(lines[1])
        const sideB = parseTeamScoreLine(lines[2])
        if (!sideA.name || !sideB.name) return

        // Line 3 is typically "CR & FC Grounds 3.45 PM"
        const venueLine = lines[3] && !/report\s*\|/i.test(lines[3]) ? lines[3] : ''
        const timeMatch = venueLine.match(/(\d{1,2}[.:]\d{2}\s*(?:AM|PM))$/i)
        const timeStr = timeMatch ? timeMatch[1] : ''
        const venue = timeMatch ? cleanText(venueLine.slice(0, timeMatch.index)) : cleanText(venueLine)

        const isFinished = sideA.hasScore && sideB.hasScore

        panelMatches.push({
          sectionKey,
          panelTitle,
          headerNote,
          dateStr,
          kickoff: [dateStr, timeStr].filter(Boolean).join(' '),
          teamA: sideA.name,
          teamB: sideB.name,
          scoreA: sideA.score,
          scoreB: sideB.score,
          status: isFinished ? 'finished' : 'upcoming',
          minute: isFinished ? 80 : 0,
          venue: venue || 'TBC',
        })
      })

      // Assign knockout round names cleanly so Tournament.jsx renders the bracket
      panelMatches.forEach((m) => {
        let round = panelTitle
        if (sectionKey === 'knockout') {
          const note = m.headerNote.toLowerCase()
          if (/\bfinal\b/.test(note) && !/semi|quarter/.test(note)) round = 'Final'
          else if (/\bsf\d*\b|semi/.test(note)) round = 'Semi-final'
          else if (/quarter|\bqf\d*\b/.test(note) || panelMatches.length === 4) round = 'Quarter-final'
          else if (panelMatches.length >= 6) round = 'Round of 16'
          else if (panelMatches.length === 2) round = 'Semi-final'
          else if (panelMatches.length === 1) round = 'Final'
        }
        fixtures.push({ ...m, round })
      })
    }
  })

  return { season, pageTitle, standingsTables, fixtures }
}

export async function fetchThePapareData(url = THEPAPARE_PROXY_URL) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) {
    throw new Error(`Could not reach ThePapare (HTTP ${res.status}).`)
  }
  const html = await res.text()
  const parsed = parseThePapareHtml(html)
  if (parsed.standingsTables.length === 0 && parsed.fixtures.length === 0) {
    throw new Error('Fetched the page, but no standings tables or fixtures were detected.')
  }
  return parsed
}

export function applyThePapareSync(
  parsed,
  { ageGroupId = 'u20', syncStandings = true, syncMatches = true } = {},
) {
  const { season, standingsTables, fixtures } = parsed

  const tournamentDefs = {
    round2: {
      id: `tp_tr_${season}_r2`,
      name: 'Dialog Schools Rugby League (2nd Round)',
      season,
      ageGroup: ageGroupId,
      type: 'league',
    },
    round1: {
      id: `tp_tr_${season}_r1`,
      name: 'Dialog Schools Rugby League (1st Round)',
      season,
      ageGroup: ageGroupId,
      type: 'league',
    },
    knockout: {
      id: `tp_tr_${season}_ko`,
      name: 'President\u2019s Trophy Knockouts',
      season,
      ageGroup: ageGroupId,
      type: 'knockout',
    },
  }

  // Only create/update tournaments that actually have data in the live fetch
  const neededKeys = new Set([
    ...(syncStandings ? standingsTables.map((t) => t.sectionKey) : []),
    ...(syncMatches ? fixtures.map((f) => f.sectionKey) : []),
  ])

  const existingTournaments = getTournaments()
  const tMap = new Map(existingTournaments.map((t) => [t.id, t]))
  for (const key of neededKeys) {
    const def = tournamentDefs[key]
    if (def) tMap.set(def.id, { ...tMap.get(def.id), ...def })
  }
  saveTournaments([...tMap.values()])

  // Map (sectionKey -> schoolKey -> divisionId) so fixtures get linked to their division
  const schoolDivLookup = new Map()
  let syncedDivisions = 0
  let syncedTeams = 0

  if (syncStandings && standingsTables.length > 0) {
    const existingDivs = getDivisions()
    const divMap = new Map(existingDivs.map((d) => [d.id, d]))
    const existingTeams = getTeams()
    const teamMap = new Map(existingTeams.map((t) => [t.id, t]))

    // Keep a lookup by schoolKey to carry over any existing custom crest/colour/coach/bio
    const existingProfileBySchool = new Map()
    existingTeams.forEach((t) => {
      const k = schoolKey(t.name)
      if (!existingProfileBySchool.has(k) && (t.crest || t.city || t.coach || t.about)) {
        existingProfileBySchool.set(k, t)
      }
    })

    standingsTables.forEach((tbl) => {
      const tr = tournamentDefs[tbl.sectionKey]
      if (!tr) return
      const divId = `tp_div_${season}_${tbl.sectionKey}_${slug(tbl.divisionName)}`
      divMap.set(divId, { id: divId, name: tbl.divisionName, tournamentId: tr.id })
      syncedDivisions++

      if (!schoolDivLookup.has(tbl.sectionKey)) schoolDivLookup.set(tbl.sectionKey, new Map())
      const sMap = schoolDivLookup.get(tbl.sectionKey)

      tbl.teams.forEach((row) => {
        const sKey = schoolKey(row.name)
        sMap.set(sKey, divId)
        const teamId = `tp_team_${divId}_${slug(row.name)}`
        const prev = teamMap.get(teamId)
        const inherited = existingProfileBySchool.get(sKey)
        teamMap.set(teamId, {
          ...EMPTY_SCHOOL_PROFILE,
          ...(inherited ? {
            crest: inherited.crest,
            color: inherited.color,
            city: inherited.city,
            ground: inherited.ground,
            coach: inherited.coach,
            founded: inherited.founded,
            about: inherited.about,
          } : {}),
          ...prev,
          id: teamId,
          name: row.name,
          division: divId,
          wins: row.wins,
          losses: row.losses,
          draws: row.draws,
          points: row.points,
          pf: row.pf,
          pa: row.pa,
          pd: row.pd,
          bp: row.bp,
        })
        syncedTeams++
      })
    })

    saveDivisions([...divMap.values()])
    saveTeams([...teamMap.values()])
  }

  let syncedMatches = 0
  if (syncMatches && fixtures.length > 0) {
    const existingMatches = getMatches()
    const matchMap = new Map(existingMatches.map((m) => [m.id, m]))

    fixtures.forEach((f) => {
      const tr = tournamentDefs[f.sectionKey]
      if (!tr) return
      const matchId = `tp_m_${season}_${f.sectionKey}_${slug(f.dateStr)}_${slug(f.teamA)}_${slug(f.teamB)}`
      const sMap = schoolDivLookup.get(f.sectionKey)
      const divA = sMap?.get(schoolKey(f.teamA))
      const divB = sMap?.get(schoolKey(f.teamB))
      const division = divA && divA === divB ? divA : (divA || divB || '')

      const prev = matchMap.get(matchId)
      matchMap.set(matchId, {
        ...prev,
        id: matchId,
        tournamentId: tr.id,
        division,
        round: f.round,
        teamA: f.teamA,
        teamB: f.teamB,
        scoreA: f.scoreA,
        scoreB: f.scoreB,
        status: f.status,
        minute: f.minute,
        venue: f.venue,
        kickoff: f.kickoff,
      })
      syncedMatches++
    })

    saveMatches([...matchMap.values()])
  }

  const meta = {
    lastSyncedAt: new Date().toISOString(),
    ageGroupId,
    counts: {
      tournaments: neededKeys.size,
      divisions: syncedDivisions,
      teams: syncedTeams,
      matches: syncedMatches,
    },
  }
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta))
  return meta
}

export function getLastSyncMeta() {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
