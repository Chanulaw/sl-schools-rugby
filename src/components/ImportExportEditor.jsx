import { useState } from 'react'
import {
  getTeams, getPlayers, savePlayers, getMatches, saveMatches,
  exportAllData, importAllData, EMPTY_PLAYER_STATS, POSITIONS,
} from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { parseCsv, toCsv, downloadFile } from '../lib/csv.js'
import {
  THEPAPARE_SOURCE_URL, THEPAPARE_PROXY_URL,
  fetchThePapareData, applyThePapareSync, getLastSyncMeta,
} from '../lib/thepapareSync.js'
import { TournamentPicker } from './StandingsEditor.jsx'

function ThePapareSyncSection() {
  const { ageGroups } = useLookups()
  const [ageGroupId, setAgeGroupId] = useState(
    () => getLastSyncMeta()?.ageGroupId || ageGroups.find((a) => a.id === 'u20')?.id || ageGroups[0]?.id || 'u20',
  )
  const [syncStandings, setSyncStandings] = useState(true)
  const [syncMatches, setSyncMatches] = useState(true)
  const [endpoint, setEndpoint] = useState(THEPAPARE_PROXY_URL)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [meta, setMeta] = useState(getLastSyncMeta)

  async function runSync() {
    if (!syncStandings && !syncMatches) {
      setError('Select at least one option to sync.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const parsed = await fetchThePapareData(endpoint)
      const saved = applyThePapareSync(parsed, { ageGroupId, syncStandings, syncMatches })
      setMeta(saved)
    } catch (err) {
      setError(err.message || 'Live sync failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="border-2 border-pitch/25 bg-pitch/[0.03] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl text-pitch">LIVE SYNC — THEPAPARE.COM</h3>
          <p className="text-sm text-ink/70">
            Fetches live fixtures, results, and points tables directly from{' '}
            <a href={THEPAPARE_SOURCE_URL} target="_blank" rel="noreferrer" className="text-pitch font-semibold underline">
              thepapare.com/schoolsrugby/fixtures-results
            </a>{' '}
            (nothing hardcoded). Re-syncing updates existing tournaments, divisions, and matches in place.
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-sm items-end">
        <label>
          <span className="block text-xs text-ink/60 mb-1">Assign synced tournaments to age group</span>
          <select
            value={ageGroupId}
            onChange={(e) => setAgeGroupId(e.target.value)}
            className="border rounded px-3 py-1.5 w-full bg-white"
          >
            {ageGroups.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>

        <div className="flex flex-wrap gap-4 pb-1.5">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={syncStandings} onChange={(e) => setSyncStandings(e.target.checked)} />
            <span>Points tables &amp; teams</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={syncMatches} onChange={(e) => setSyncMatches(e.target.checked)} />
            <span>Fixtures &amp; results</span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={runSync}
          disabled={loading}
          className="bg-pitch text-cream px-4 py-2 rounded font-semibold hover:bg-pitch-light disabled:opacity-50"
        >
          {loading ? 'Syncing live data…' : 'Sync live data now'}
        </button>
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-xs text-ink/60 hover:text-ink underline"
        >
          {showAdvanced ? 'Hide proxy URL' : 'Proxy URL settings'}
        </button>
      </div>

      {showAdvanced && (
        <label className="block text-xs">
          <span className="block text-ink/60 mb-1">
            Fetch endpoint (uses local Vite proxy by default; swap for your own serverless proxy in production)
          </span>
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            className="border rounded px-2 py-1.5 w-full bg-white font-mono text-xs"
          />
        </label>
      )}

      {error && <p className="text-sm text-red-600 font-semibold">{error}</p>}

      {meta && (
        <div className="text-xs bg-white border border-ink/10 rounded px-3 py-2 text-ink/70">
          Last synced: <strong>{new Date(meta.lastSyncedAt).toLocaleString()}</strong> —{' '}
          <strong>{meta.counts.tournaments}</strong> tournaments ·{' '}
          <strong>{meta.counts.divisions}</strong> divisions ·{' '}
          <strong>{meta.counts.teams}</strong> teams ·{' '}
          <strong>{meta.counts.matches}</strong> matches.
        </div>
      )}
    </section>
  )
}

const FIXTURE_HEADERS = [
  'teamA', 'teamB', 'division', 'round', 'venue', 'kickoff', 'status', 'scoreA', 'scoreB', 'minute',
]

const SQUAD_HEADERS = [
  'name', 'number', 'position', 'grade', 'height', 'weight', 'captain', 'bio',
  'matches', 'tries', 'conversions', 'penalties', 'dropGoals', 'yellowCards', 'redCards',
]

const VALID_STATUS = new Set(['upcoming', 'live', 'finished'])

function toBool(v) {
  return ['true', 'yes', '1', 'y', 'c'].includes(String(v || '').trim().toLowerCase())
}

function toNum(v, fallback = 0) {
  if (v === '' || v == null) return fallback
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

function FixturesCsvSection() {
  const matches = useLiveData(getMatches)
  const teams = useLiveData(getTeams)
  const { tournaments, divisions } = useLookups()
  const [pickedTournament, setPickedTournament] = useState('')
  const [defaultDiv, setDefaultDiv] = useState('')
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')

  const tournamentId = tournaments.some((t) => t.id === pickedTournament)
    ? pickedTournament
    : tournaments[0]?.id || ''
  const tDivisions = divisions.filter((d) => d.tournamentId === tournamentId)
  const knownSchools = new Set(teams.map((t) => t.name.trim().toLowerCase()))

  function downloadTemplate() {
    const sample = [
      {
        teamA: teams[0]?.name || 'Royal College',
        teamB: teams[1]?.name || 'Trinity College',
        division: tDivisions[0]?.name || '',
        round: 'Round 1',
        venue: 'Longden Place',
        kickoff: '2026-10-04 16:00',
        status: 'upcoming',
        scoreA: 0,
        scoreB: 0,
        minute: 0,
      },
    ]
    downloadFile('fixtures-template.csv', toCsv(FIXTURE_HEADERS, sample), 'text/csv;charset=utf-8')
  }

  function exportCurrent() {
    const divNameById = Object.fromEntries(divisions.map((d) => [d.id, d.name]))
    const rows = matches
      .filter((m) => !tournamentId || m.tournamentId === tournamentId)
      .map((m) => ({
        teamA: m.teamA,
        teamB: m.teamB,
        division: divNameById[m.division] || m.division || '',
        round: m.round || '',
        venue: m.venue || '',
        kickoff: m.kickoff || '',
        status: m.status || 'upcoming',
        scoreA: m.scoreA ?? 0,
        scoreB: m.scoreB ?? 0,
        minute: m.minute ?? 0,
      }))
    downloadFile('fixtures-export.csv', toCsv(FIXTURE_HEADERS, rows), 'text/csv;charset=utf-8')
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setMessage('')
    try {
      const text = await file.text()
      const rawRows = parseCsv(text)
      if (rawRows.length === 0) {
        setMessage('The CSV file has no data rows.')
        return
      }
      const parsed = rawRows
        .map((r, idx) => {
          const teamA = r.teama || r['team a'] || r.home || ''
          const teamB = r.teamb || r['team b'] || r.away || ''
          if (!teamA && !teamB) return null

          // Match division by name or id within the chosen tournament
          const rawDiv = (r.division || '').toLowerCase()
          const matchedDiv = tDivisions.find(
            (d) => d.id.toLowerCase() === rawDiv || d.name.toLowerCase() === rawDiv,
          )
          const status = VALID_STATUS.has((r.status || '').toLowerCase())
            ? r.status.toLowerCase()
            : 'upcoming'

          return {
            key: idx,
            teamA,
            teamB,
            division: matchedDiv?.id || defaultDiv || '',
            divisionName: matchedDiv?.name || tDivisions.find((d) => d.id === defaultDiv)?.name || '—',
            round: r.round || '',
            venue: r.venue || 'TBC',
            kickoff: r.kickoff || '',
            status,
            scoreA: toNum(r.scorea ?? r['score a'], 0),
            scoreB: toNum(r.scoreb ?? r['score b'], 0),
            minute: toNum(r.minute, status === 'finished' ? 80 : 0),
            warnA: teamA && !knownSchools.has(teamA.toLowerCase()),
            warnB: teamB && !knownSchools.has(teamB.toLowerCase()),
          }
        })
        .filter(Boolean)

      if (parsed.length === 0) {
        setMessage('No valid fixture rows found. Make sure columns include teamA and teamB.')
        return
      }
      setPreview(parsed)
    } catch {
      setMessage('Could not read that CSV file.')
    }
  }

  function confirmImport() {
    if (!preview || !tournamentId) return
    const now = Date.now()
    const newMatches = preview.map((r, i) => ({
      id: `m${now}_${i}`,
      tournamentId,
      division: r.division,
      round: r.round,
      teamA: r.teamA,
      teamB: r.teamB,
      scoreA: r.scoreA,
      scoreB: r.scoreB,
      status: r.status,
      minute: r.minute,
      venue: r.venue,
      kickoff: r.kickoff,
    }))
    saveMatches([...newMatches, ...matches])
    setMessage(`Imported ${newMatches.length} fixture(s).`)
    setPreview(null)
  }

  return (
    <section className="border border-ink/10 rounded-lg p-5 space-y-4">
      <div>
        <h3 className="font-display text-2xl">FIXTURES — CSV / EXCEL</h3>
        <p className="text-sm text-ink/60">
          Bulk-upload matches from Excel or Google Sheets (save as CSV), or export existing fixtures.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <label>
          <span className="block text-xs text-ink/60 mb-1">Target tournament</span>
          <TournamentPicker
            value={tournamentId}
            onChange={(id) => { setPickedTournament(id); setDefaultDiv(''); setPreview(null) }}
            className="w-full"
          />
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Default division / pool (if blank in CSV)</span>
          <select
            value={defaultDiv}
            onChange={(e) => setDefaultDiv(e.target.value)}
            className="border rounded px-3 py-1.5 w-full bg-white"
          >
            <option value="">— None —</option>
            {tDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={downloadTemplate} className="border border-ink/20 px-3 py-1.5 rounded font-semibold hover:bg-ink/5">
          Download template CSV
        </button>
        <button type="button" onClick={exportCurrent} className="border border-ink/20 px-3 py-1.5 rounded font-semibold hover:bg-ink/5">
          Export current fixtures
        </button>
        <label className="bg-gold text-ink px-3 py-1.5 rounded font-semibold cursor-pointer hover:bg-gold-light">
          Upload fixtures CSV
          <input type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
        </label>
      </div>

      {message && <p className="text-sm font-semibold text-pitch">{message}</p>}

      {preview && (
        <div className="space-y-3 pt-2 border-t border-ink/10">
          <p className="text-sm font-semibold">Preview ({preview.length} fixtures ready to import)</p>
          <div className="overflow-x-auto border border-ink/10 rounded">
            <table className="w-full text-xs">
              <thead className="bg-ink/5 text-left">
                <tr>
                  <th className="px-2 py-2">Team A</th>
                  <th className="px-2 py-2">Team B</th>
                  <th className="px-2 py-2">Division</th>
                  <th className="px-2 py-2">Round</th>
                  <th className="px-2 py-2">Venue</th>
                  <th className="px-2 py-2">Kick-off</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {preview.map((r) => (
                  <tr key={r.key}>
                    <td className={`px-2 py-1.5 ${r.warnA ? 'text-amber-700 font-semibold' : ''}`}>
                      {r.teamA}{r.warnA ? ' *' : ''}
                    </td>
                    <td className={`px-2 py-1.5 ${r.warnB ? 'text-amber-700 font-semibold' : ''}`}>
                      {r.teamB}{r.warnB ? ' *' : ''}
                    </td>
                    <td className="px-2 py-1.5">{r.divisionName}</td>
                    <td className="px-2 py-1.5">{r.round || '—'}</td>
                    <td className="px-2 py-1.5">{r.venue}</td>
                    <td className="px-2 py-1.5">{r.kickoff || '—'}</td>
                    <td className="px-2 py-1.5">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.some((r) => r.warnA || r.warnB) && (
            <p className="text-xs text-amber-700">
              * Highlighted school names don't exactly match an existing team in Standings (you can still import and fix them later).
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={confirmImport} className="bg-pitch text-cream text-sm font-semibold px-4 py-1.5 rounded">
              Import {preview.length} fixture{preview.length === 1 ? '' : 's'}
            </button>
            <button type="button" onClick={() => setPreview(null)} className="border text-sm px-4 py-1.5 rounded">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function SquadCsvSection() {
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const { divisions, divisionLabel } = useLookups()
  const [schoolId, setSchoolId] = useState('')
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')

  const school = teams.find((t) => t.id === schoolId)

  function downloadTemplate() {
    const sample = [
      {
        name: 'Kasun Perera', number: 10, position: 'Fly-half', grade: 'Grade 13',
        height: 178, weight: 76, captain: 'yes', bio: 'Playmaker and kicker',
        matches: 0, tries: 0, conversions: 0, penalties: 0, dropGoals: 0, yellowCards: 0, redCards: 0,
      },
    ]
    downloadFile('squad-template.csv', toCsv(SQUAD_HEADERS, sample), 'text/csv;charset=utf-8')
  }

  function exportCurrent() {
    if (!school) return setMessage('Select a school first to export its squad.')
    const rows = players
      .filter((p) => p.teamId === school.id)
      .map((p) => ({
        name: p.name,
        number: p.number ?? '',
        position: p.position || POSITIONS[0],
        grade: p.grade || '',
        height: p.height ?? '',
        weight: p.weight ?? '',
        captain: p.captain ? 'yes' : 'no',
        bio: p.bio || '',
        matches: p.matches ?? 0,
        tries: p.tries ?? 0,
        conversions: p.conversions ?? 0,
        penalties: p.penalties ?? 0,
        dropGoals: p.dropGoals ?? 0,
        yellowCards: p.yellowCards ?? 0,
        redCards: p.redCards ?? 0,
      }))
    const slug = school.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    downloadFile(`${slug}-squad.csv`, toCsv(SQUAD_HEADERS, rows), 'text/csv;charset=utf-8')
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!school) return setMessage('Select a target school first.')
    setMessage('')
    try {
      const text = await file.text()
      const rawRows = parseCsv(text)
      const parsed = rawRows
        .map((r, idx) => {
          const name = r.name || r['full name'] || r.player || ''
          if (!name) return null
          return {
            key: idx,
            name,
            number: r.number === '' || r.number == null ? '' : toNum(r.number, ''),
            position: r.position || POSITIONS[0],
            grade: r.grade || '',
            height: r.height === '' || r.height == null ? '' : toNum(r.height, ''),
            weight: r.weight === '' || r.weight == null ? '' : toNum(r.weight, ''),
            captain: toBool(r.captain),
            bio: r.bio || '',
            photo: '',
            ...EMPTY_PLAYER_STATS,
            matches: toNum(r.matches, 0),
            tries: toNum(r.tries, 0),
            conversions: toNum(r.conversions, 0),
            penalties: toNum(r.penalties, 0),
            dropGoals: toNum(r.dropgoals ?? r['drop goals'], 0),
            yellowCards: toNum(r.yellowcards ?? r['yellow cards'], 0),
            redCards: toNum(r.redcards ?? r['red cards'], 0),
          }
        })
        .filter(Boolean)

      if (parsed.length === 0) {
        setMessage('No valid player rows found. Make sure the CSV has a "name" column.')
        return
      }
      setPreview(parsed)
    } catch {
      setMessage('Could not read that CSV file.')
    }
  }

  function confirmImport() {
    if (!preview || !school) return
    const now = Date.now()
    const added = preview.map(({ key, ...p }, i) => ({
      ...p,
      id: `p${now}_${i}`,
      teamId: school.id,
    }))
    savePlayers([...players, ...added])
    setMessage(`Imported ${added.length} player(s) into ${school.name}.`)
    setPreview(null)
  }

  return (
    <section className="border border-ink/10 rounded-lg p-5 space-y-4">
      <div>
        <h3 className="font-display text-2xl">SCHOOL SQUADS — CSV / EXCEL</h3>
        <p className="text-sm text-ink/60">
          Bulk-upload a school’s squad list with positions and stats, or export an existing squad.
        </p>
      </div>

      <label className="block text-sm">
        <span className="block text-xs text-ink/60 mb-1">Target school</span>
        <select
          value={schoolId}
          onChange={(e) => { setSchoolId(e.target.value); setPreview(null); setMessage('') }}
          className="border rounded px-3 py-1.5 w-full md:w-96 bg-white"
        >
          <option value="">— Select school —</option>
          {divisions.map((d) => (
            <optgroup key={d.id} label={divisionLabel(d)}>
              {teams.filter((t) => t.division === d.id).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={downloadTemplate} className="border border-ink/20 px-3 py-1.5 rounded font-semibold hover:bg-ink/5">
          Download template CSV
        </button>
        <button type="button" onClick={exportCurrent} disabled={!school} className="border border-ink/20 px-3 py-1.5 rounded font-semibold hover:bg-ink/5 disabled:opacity-40">
          Export school squad
        </button>
        <label className={`px-3 py-1.5 rounded font-semibold ${school ? 'bg-gold text-ink cursor-pointer hover:bg-gold-light' : 'bg-ink/10 text-ink/40 cursor-not-allowed'}`}>
          Upload squad CSV
          <input type="file" accept=".csv,text/csv" disabled={!school} onChange={onFile} className="hidden" />
        </label>
      </div>

      {message && <p className="text-sm font-semibold text-pitch">{message}</p>}

      {preview && school && (
        <div className="space-y-3 pt-2 border-t border-ink/10">
          <p className="text-sm font-semibold">Preview ({preview.length} players for {school.name})</p>
          <div className="overflow-x-auto border border-ink/10 rounded">
            <table className="w-full text-xs">
              <thead className="bg-ink/5 text-left">
                <tr>
                  <th className="px-2 py-2">#</th>
                  <th className="px-2 py-2">Name</th>
                  <th className="px-2 py-2">Position</th>
                  <th className="px-2 py-2">Grade</th>
                  <th className="px-2 py-2">Tries</th>
                  <th className="px-2 py-2">Captain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {preview.map((p) => (
                  <tr key={p.key}>
                    <td className="px-2 py-1.5">{p.number || '—'}</td>
                    <td className="px-2 py-1.5 font-semibold">{p.name}</td>
                    <td className="px-2 py-1.5">{p.position}</td>
                    <td className="px-2 py-1.5">{p.grade || '—'}</td>
                    <td className="px-2 py-1.5">{p.tries}</td>
                    <td className="px-2 py-1.5">{p.captain ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={confirmImport} className="bg-pitch text-cream text-sm font-semibold px-4 py-1.5 rounded">
              Import {preview.length} player{preview.length === 1 ? '' : 's'}
            </button>
            <button type="button" onClick={() => setPreview(null)} className="border text-sm px-4 py-1.5 rounded">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function JsonBackupSection() {
  const [status, setStatus] = useState('')
  const snapshot = useLiveData(exportAllData)

  function downloadBackup() {
    const date = new Date().toISOString().slice(0, 10)
    downloadFile(
      `sl-rugby-backup-${date}.json`,
      JSON.stringify(exportAllData(), null, 2),
      'application/json;charset=utf-8',
    )
    setStatus('Backup downloaded.')
  }

  async function onRestore(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setStatus('')
    try {
      const parsed = JSON.parse(await file.text())
      const summary = [
        `${parsed.ageGroups?.length ?? '?'} age groups`,
        `${parsed.tournaments?.length ?? '?'} tournaments`,
        `${parsed.divisions?.length ?? '?'} divisions`,
        `${parsed.teams?.length ?? '?'} schools`,
        `${parsed.players?.length ?? '?'} players`,
        `${parsed.matches?.length ?? '?'} matches`,
        `${parsed.news?.length ?? '?'} news articles`,
      ].join(', ')
      if (!window.confirm(`Replace ALL current league data with this backup?\n\nContains: ${summary}.`)) {
        return
      }
      importAllData(parsed)
      setStatus('Backup restored successfully.')
    } catch (err) {
      setStatus(`Restore failed: ${err.message || 'invalid JSON file'}`)
    }
  }

  return (
    <section className="border border-ink/10 rounded-lg p-5 space-y-4">
      <div>
        <h3 className="font-display text-2xl">FULL LEAGUE BACKUP &amp; RESTORE (JSON)</h3>
        <p className="text-sm text-ink/60">
          Save a complete copy of all age groups, tournaments, divisions, schools, players, matches, and news, or restore from a previous backup.
        </p>
      </div>

      <p className="text-xs text-ink/60 bg-ink/[0.03] rounded px-3 py-2">
        Currently stored: <strong>{snapshot.ageGroups.length}</strong> age groups ·{' '}
        <strong>{snapshot.tournaments.length}</strong> tournaments ·{' '}
        <strong>{snapshot.divisions.length}</strong> divisions ·{' '}
        <strong>{snapshot.teams.length}</strong> schools ·{' '}
        <strong>{snapshot.players.length}</strong> players ·{' '}
        <strong>{snapshot.matches.length}</strong> matches ·{' '}
        <strong>{snapshot.news.length}</strong> news
      </p>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={downloadBackup} className="bg-pitch text-cream px-4 py-1.5 rounded font-semibold">
          Download JSON backup
        </button>
        <label className="border border-ink/20 px-4 py-1.5 rounded font-semibold cursor-pointer hover:bg-ink/5">
          Restore from JSON backup
          <input type="file" accept=".json,application/json" onChange={onRestore} className="hidden" />
        </label>
      </div>

      {status && <p className="text-sm font-semibold text-pitch">{status}</p>}
    </section>
  )
}

export default function ImportExportEditor() {
  return (
    <div className="space-y-8">
      <ThePapareSyncSection />
      <FixturesCsvSection />
      <SquadCsvSection />
      <JsonBackupSection />
    </div>
  )
}
