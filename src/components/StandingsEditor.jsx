import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getTeams, saveTeams, getDivisions, saveDivisions,
  deleteTeams, deleteDivisions, getPlayers, EMPTY_SCHOOL_PROFILE,
} from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { uploadMedia } from '../lib/image.js'
import { initials } from '../pages/Players.jsx'

// Dropdown of tournaments grouped by age group (shared by admin editors).
export function TournamentPicker({ value, onChange, includeAll = false, className = '' }) {
  const { ageGroups, tournaments, tournamentLabel } = useLookups()
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`border rounded px-3 py-1.5 text-sm ${className}`}>
      {includeAll && <option value="">All tournaments</option>}
      {!includeAll && tournaments.length === 0 && <option value="">Create a tournament first</option>}
      {ageGroups.map((a) => {
        const list = tournaments.filter((t) => t.ageGroup === a.id)
        if (!list.length) return null
        return (
          <optgroup key={a.id} label={a.name}>
            {list.map((t) => <option key={t.id} value={t.id}>{tournamentLabel(t, { withAge: false })}</option>)}
          </optgroup>
        )
      })}
    </select>
  )
}

const STAT_FIELDS = [
  { key: 'wins', label: 'W' },
  { key: 'losses', label: 'L' },
  { key: 'draws', label: 'D' },
  { key: 'points', label: 'Pts' },
]

const emptyTeam = { name: '', wins: 0, losses: 0, draws: 0, points: 0 }

function AddTeamForm({ onAdd }) {
  const [form, setForm] = useState(emptyTeam)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!form.name.trim()) return
        onAdd({ ...EMPTY_SCHOOL_PROFILE, ...form, name: form.name.trim() })
        setForm(emptyTeam)
      }}
      className="grid grid-cols-2 md:grid-cols-7 gap-2 items-end text-sm bg-gold/10 rounded-lg p-3"
    >
      <label className="col-span-2 md:col-span-2">
        <span className="block text-xs text-ink/60 mb-1">School / team name</span>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Isipathana College"
          className="border rounded px-2 py-1 w-full"
        />
      </label>
      {STAT_FIELDS.map((f) => (
        <label key={f.key}>
          <span className="block text-xs text-ink/60 mb-1">{f.label}</span>
          <input
            type="number"
            min="0"
            value={form[f.key]}
            onChange={(e) => setForm({ ...form, [f.key]: Number(e.target.value) })}
            className="border rounded px-2 py-1 w-full"
          />
        </label>
      ))}
      <button className="bg-pitch text-cream font-semibold px-3 py-1.5 rounded col-span-2 md:col-span-1">
        + Add team
      </button>
    </form>
  )
}

function SchoolProfileDrawer({ team, onUpdate, onClose }) {
  const [error, setError] = useState('')

  async function onCrest(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      onUpdate({ crest: await uploadMedia(file, 'crests', 240) })
      setError('')
    } catch (err) {
      setError(err.message || 'Could not upload that image.')
    }
  }

  return (
    <div className="bg-ink/[0.03] border border-ink/10 rounded-lg p-4 mt-2 space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-pitch">School profile — {team.name}</p>
        <div className="flex items-center gap-3 text-xs">
          <Link to={`/schools/${team.id}`} className="font-semibold text-pitch hover:underline">
            View public page →
          </Link>
          <button type="button" onClick={onClose} className="text-ink/50 hover:text-ink">
            Close
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <label>
          <span className="block text-xs text-ink/60 mb-1">City</span>
          <input value={team.city || ''} onChange={(e) => onUpdate({ city: e.target.value })} placeholder="e.g. Colombo 07" className="border rounded px-2 py-1 w-full bg-white" />
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Home ground</span>
          <input value={team.ground || ''} onChange={(e) => onUpdate({ ground: e.target.value })} placeholder="e.g. Longden Place" className="border rounded px-2 py-1 w-full bg-white" />
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Head coach</span>
          <input value={team.coach || ''} onChange={(e) => onUpdate({ coach: e.target.value })} className="border rounded px-2 py-1 w-full bg-white" />
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Rugby est. (year)</span>
          <input value={team.founded || ''} onChange={(e) => onUpdate({ founded: e.target.value })} placeholder="e.g. 1916" className="border rounded px-2 py-1 w-full bg-white" />
        </label>

        <label className="col-span-2">
          <span className="block text-xs text-ink/60 mb-1">School crest / logo</span>
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded flex items-center justify-center overflow-hidden shrink-0 font-display text-cream"
              style={{ backgroundColor: team.color || '#173A2E' }}
            >
              {team.crest ? <img src={team.crest} alt="" className="w-full h-full object-cover" /> : initials(team.name)}
            </div>
            <input type="file" accept="image/*" onChange={onCrest} className="text-xs" />
            {team.crest && (
              <button type="button" onClick={() => onUpdate({ crest: '' })} className="text-xs text-red-600 font-semibold">
                Remove
              </button>
            )}
          </div>
        </label>

        <label>
          <span className="block text-xs text-ink/60 mb-1">School colour</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={team.color || '#173A2E'}
              onChange={(e) => onUpdate({ color: e.target.value })}
              className="h-9 w-12 border rounded cursor-pointer bg-white"
            />
            <span className="text-xs text-ink/60 font-mono">{team.color || '#173A2E'}</span>
          </div>
        </label>

        <label className="col-span-2 md:col-span-4">
          <span className="block text-xs text-ink/60 mb-1">About the school rugby programme</span>
          <textarea
            value={team.about || ''}
            onChange={(e) => onUpdate({ about: e.target.value })}
            rows={2}
            className="border rounded px-2 py-1 w-full bg-white"
          />
        </label>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

function DivisionCard({ division, siblings, teams, allTeams, onRename, onDelete }) {
  const [profileId, setProfileId] = useState(null)

  function update(id, patch) {
    saveTeams(allTeams.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }
  function addTeam(team) {
    saveTeams([...allTeams, { id: 't' + Date.now(), division: division.id, ...team }])
  }
  function removeTeam(t) {
    const players = getPlayers().filter((p) => p.teamId === t.id).length
    const msg = players
      ? `Remove ${t.name} and its ${players} player profile(s)?`
      : `Remove ${t.name}?`
    if (window.confirm(msg)) {
      if (profileId === t.id) setProfileId(null)
      deleteTeams([t.id])
    }
  }

  const sorted = [...teams].sort((a, b) => b.points - a.points)

  return (
    <div className="border border-ink/10 rounded-lg p-4 space-y-3">
      <div className="flex items-center gap-3">
        <input
          value={division.name}
          onChange={(e) => onRename(e.target.value)}
          className="font-display text-xl border-b border-transparent hover:border-ink/20 focus:border-ink/40 outline-none flex-1 bg-transparent"
        />
        <span className="text-xs text-ink/50">{teams.length} team{teams.length === 1 ? '' : 's'}</span>
        <button onClick={onDelete} className="text-red-600 text-xs font-semibold">
          Delete division
        </button>
      </div>

      {sorted.length > 0 && (
        <div className="space-y-2">
          <div className="hidden md:grid md:grid-cols-9 gap-2 text-xs text-ink/50 px-1">
            <span className="md:col-span-2">Team</span>
            <span>Division</span>
            {STAT_FIELDS.map((f) => <span key={f.key}>{f.label}</span>)}
            <span className="col-span-2" />
          </div>
          {sorted.map((t) => (
            <div key={t.id}>
              <div className="grid grid-cols-2 md:grid-cols-9 gap-2 items-center text-sm">
                <input
                  value={t.name}
                  onChange={(e) => update(t.id, { name: e.target.value })}
                  className="border rounded px-2 py-1 col-span-2"
                />
                <select
                  value={t.division}
                  onChange={(e) => update(t.id, { division: e.target.value })}
                  className="border rounded px-2 py-1"
                  title="Move to another division in this tournament"
                >
                  {siblings.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                {STAT_FIELDS.map((f) => (
                  <input
                    key={f.key}
                    type="number"
                    min="0"
                    value={t[f.key]}
                    onChange={(e) => update(t.id, { [f.key]: Number(e.target.value) })}
                    className="border rounded px-2 py-1 w-full"
                    aria-label={f.label}
                  />
                ))}
                <div className="col-span-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setProfileId(profileId === t.id ? null : t.id)}
                    className="text-pitch text-xs font-semibold hover:underline"
                  >
                    {profileId === t.id ? 'Hide profile' : 'Profile'}
                  </button>
                  <button onClick={() => removeTeam(t)} className="text-red-600 text-xs font-semibold">
                    Remove
                  </button>
                </div>
              </div>
              {profileId === t.id && (
                <SchoolProfileDrawer
                  team={t}
                  onUpdate={(patch) => update(t.id, patch)}
                  onClose={() => setProfileId(null)}
                />
              )}
            </div>
          ))}
        </div>
      )}
      {sorted.length === 0 && <p className="text-sm text-ink/50">No teams in this division yet.</p>}

      <AddTeamForm onAdd={addTeam} />
    </div>
  )
}

export default function StandingsEditor() {
  const teams = useLiveData(getTeams)
  const divisions = useLiveData(getDivisions)
  const { tournaments } = useLookups()
  const [picked, setPicked] = useState('')
  const [newName, setNewName] = useState('')

  const tournamentId = tournaments.some((t) => t.id === picked) ? picked : tournaments[0]?.id || ''
  const tDivisions = divisions.filter((d) => d.tournamentId === tournamentId)

  function createDivision(e) {
    e.preventDefault()
    const name = newName.trim()
    if (!name || !tournamentId) return
    saveDivisions([...divisions, { id: 'd' + Date.now(), name, tournamentId }])
    setNewName('')
  }
  function renameDivision(id, name) {
    saveDivisions(divisions.map((d) => (d.id === id ? { ...d, name } : d)))
  }
  function deleteDivision(division) {
    const ids = teams.filter((t) => t.division === division.id).map((t) => t.id)
    const players = getPlayers().filter((p) => ids.includes(p.teamId)).length
    const msg = ids.length
      ? `Delete "${division.name}" with its ${ids.length} team(s) and ${players} player profile(s)? This can't be undone.`
      : `Delete "${division.name}"?`
    if (window.confirm(msg)) deleteDivisions([division.id])
  }

  return (
    <section className="mb-14">
      <h2 className="font-display text-2xl mb-4">TEAMS &amp; STANDINGS</h2>

      <label className="block mb-6">
        <span className="block text-xs text-ink/60 mb-1">Tournament</span>
        <TournamentPicker value={tournamentId} onChange={setPicked} className="w-full md:w-96" />
      </label>

      {tournamentId && (
        <>
          <form onSubmit={createDivision} className="flex gap-2 mb-6">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New division / pool name, e.g. Division C or Pool A"
              className="border rounded px-3 py-1.5 flex-1 text-sm"
            />
            <button className="text-sm font-semibold bg-gold text-ink px-3 py-1.5 rounded">
              + Create division table
            </button>
          </form>

          <div className="space-y-6">
            {tDivisions.map((d) => (
              <DivisionCard
                key={d.id}
                division={d}
                siblings={tDivisions}
                teams={teams.filter((t) => t.division === d.id)}
                allTeams={teams}
                onRename={(name) => renameDivision(d.id, name)}
                onDelete={() => deleteDivision(d)}
              />
            ))}
            {tDivisions.length === 0 && (
              <p className="text-sm text-ink/50">
                No divisions in this tournament yet. Knockout cups don't need one — their bracket
                is built from matches. Create a division above if you want a standings table.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  )
}
