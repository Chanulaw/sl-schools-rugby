import { useState } from 'react'
import {
  getTeams, getPlayers, savePlayers, POSITIONS,
  EMPTY_PLAYER_STATS, playerPoints,
} from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { useLookups } from '../lib/useLookups.js'
import { uploadMedia } from '../lib/image.js'
import { initials } from '../pages/Players.jsx'

const emptyPlayer = {
  name: '', number: '', position: POSITIONS[0], grade: '',
  height: '', weight: '', photo: '', captain: false, bio: '',
  ...EMPTY_PLAYER_STATS,
}

const STAT_INPUTS = [
  { key: 'matches', label: 'Matches' },
  { key: 'tries', label: 'Tries (5)' },
  { key: 'conversions', label: 'Conv (2)' },
  { key: 'penalties', label: 'Pen (3)' },
  { key: 'dropGoals', label: 'Drop G (3)' },
  { key: 'yellowCards', label: 'Yellow' },
  { key: 'redCards', label: 'Red' },
]

function Field({ label, children, className = '' }) {
  return (
    <label className={className}>
      <span className="block text-xs text-ink/60 mb-1">{label}</span>
      {children}
    </label>
  )
}

function PlayerForm({ initial, editing, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  async function onPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      set({ photo: await uploadMedia(file, 'players', 360) })
    } catch (err) {
      setError(err.message || 'Could not upload that image.')
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!form.name.trim()) return setError('Player name is required.')
        try {
          onSave({
            ...form,
            name: form.name.trim(),
            number: form.number === '' ? '' : Number(form.number),
            height: form.height === '' ? '' : Number(form.height),
            weight: form.weight === '' ? '' : Number(form.weight),
            matches: Number(form.matches) || 0,
            tries: Number(form.tries) || 0,
            conversions: Number(form.conversions) || 0,
            penalties: Number(form.penalties) || 0,
            dropGoals: Number(form.dropGoals) || 0,
            yellowCards: Number(form.yellowCards) || 0,
            redCards: Number(form.redCards) || 0,
          })
          if (!editing) setForm(emptyPlayer)
          setError('')
        } catch {
          setError('Could not save — browser storage may be full. Try a smaller photo.')
        }
      }}
      className="bg-gold/10 rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm"
    >
      <p className="col-span-2 md:col-span-4 font-semibold">
        {editing ? `Editing ${initial.name}` : 'New player profile'}
      </p>
      <Field label="Full name *" className="col-span-2">
        <input value={form.name} onChange={(e) => set({ name: e.target.value })} className="border rounded px-2 py-1 w-full" />
      </Field>
      <Field label="Jersey no.">
        <input type="number" min="1" max="99" value={form.number} onChange={(e) => set({ number: e.target.value })} className="border rounded px-2 py-1 w-full" />
      </Field>
      <Field label="Position">
        <select value={form.position} onChange={(e) => set({ position: e.target.value })} className="border rounded px-2 py-1 w-full">
          {POSITIONS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </Field>
      <Field label="Grade / year">
        <input value={form.grade} onChange={(e) => set({ grade: e.target.value })} placeholder="e.g. Grade 12" className="border rounded px-2 py-1 w-full" />
      </Field>
      <Field label="Height (cm)">
        <input type="number" min="0" value={form.height} onChange={(e) => set({ height: e.target.value })} className="border rounded px-2 py-1 w-full" />
      </Field>
      <Field label="Weight (kg)">
        <input type="number" min="0" value={form.weight} onChange={(e) => set({ weight: e.target.value })} className="border rounded px-2 py-1 w-full" />
      </Field>
      <label className="flex items-center gap-2 self-end pb-1.5">
        <input type="checkbox" checked={form.captain} onChange={(e) => set({ captain: e.target.checked })} />
        <span>Team captain</span>
      </label>

      {/* Season stats for leaderboards */}
      <div className="col-span-2 md:col-span-4 border-t border-ink/10 pt-3 mt-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink/60">Season Stats (Leaderboards)</span>
          <span className="text-xs font-bold text-pitch">Total Points: {playerPoints(form)}</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
          {STAT_INPUTS.map((s) => (
            <Field key={s.key} label={s.label}>
              <input
                type="number"
                min="0"
                value={form[s.key] ?? 0}
                onChange={(e) => set({ [s.key]: Number(e.target.value) })}
                className="border rounded px-2 py-1 w-full bg-white"
              />
            </Field>
          ))}
        </div>
      </div>

      <Field label="Photo" className="col-span-2">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded bg-pitch text-cream flex items-center justify-center overflow-hidden shrink-0 font-display">
            {form.photo ? <img src={form.photo} alt="" className="w-full h-full object-cover" /> : initials(form.name || '?')}
          </div>
          <input type="file" accept="image/*" onChange={onPhoto} className="text-xs" />
          {form.photo && (
            <button type="button" onClick={() => set({ photo: '' })} className="text-xs text-red-600 font-semibold">
              Remove
            </button>
          )}
        </div>
      </Field>
      <Field label="Short bio" className="col-span-2">
        <textarea value={form.bio} onChange={(e) => set({ bio: e.target.value })} rows={2} className="border rounded px-2 py-1 w-full" />
      </Field>
      {error && <p className="col-span-2 md:col-span-4 text-red-600">{error}</p>}
      <div className="col-span-2 md:col-span-4 flex gap-2">
        <button className="bg-pitch text-cream font-semibold px-4 py-1.5 rounded">
          {editing ? 'Save changes' : '+ Create player profile'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel} className="border px-4 py-1.5 rounded">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default function PlayersEditor() {
  const { divisions, divisionLabel } = useLookups()
  const teams = useLiveData(getTeams)
  const players = useLiveData(getPlayers)
  const [schoolId, setSchoolId] = useState('')
  const [editingId, setEditingId] = useState(null)

  const school = teams.find((t) => t.id === schoolId)
  const squad = players
    .filter((p) => p.teamId === schoolId)
    .sort((a, b) => (Number(a.number) || 99) - (Number(b.number) || 99))
  const editing = squad.find((p) => p.id === editingId)

  function addPlayer(data) {
    savePlayers([...players, { ...data, id: 'p' + Date.now(), teamId: schoolId }])
  }
  function updatePlayer(data) {
    savePlayers(players.map((p) => (p.id === editingId ? { ...p, ...data } : p)))
    setEditingId(null)
  }
  function removePlayer(p) {
    if (!window.confirm(`Delete ${p.name}'s profile?`)) return
    savePlayers(players.filter((x) => x.id !== p.id))
    if (editingId === p.id) setEditingId(null)
  }

  return (
    <section className="mb-14">
      <h2 className="font-display text-2xl mb-4">PLAYER PROFILES</h2>

      <label className="block mb-6 text-sm">
        <span className="block text-xs text-ink/60 mb-1">Choose a school</span>
        <select
          value={schoolId}
          onChange={(e) => { setSchoolId(e.target.value); setEditingId(null) }}
          className="border rounded px-3 py-1.5 w-full md:w-80"
        >
          <option value="">— Select school —</option>
          {divisions.map((d) => (
            <optgroup key={d.id} label={divisionLabel(d)}>
              {teams.filter((t) => t.division === d.id).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({players.filter((p) => p.teamId === t.id).length})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {!school && <p className="text-sm text-ink/50">Select a school to view and add its players.</p>}

      {school && (
        <div className="space-y-4">
          <div className="border border-ink/10 rounded-lg divide-y divide-ink/10">
            {squad.map((p) => (
              <div key={p.id} className={`flex items-center gap-3 p-3 text-sm ${p.id === editingId ? 'bg-gold/10' : ''}`}>
                <div className="w-10 h-10 rounded bg-pitch text-cream flex items-center justify-center overflow-hidden shrink-0 font-display">
                  {p.photo ? <img src={p.photo} alt="" className="w-full h-full object-cover" /> : initials(p.name)}
                </div>
                <span className="font-display text-lg w-8 text-center">{p.number || '–'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">
                    {p.name} {p.captain && <span className="text-xs text-gold font-bold">(C)</span>}
                  </p>
                  <p className="text-xs text-ink/60">
                    {p.position}{p.grade ? ` · ${p.grade}` : ''}
                    {' · '}
                    <span className="text-pitch font-semibold">{p.tries || 0}T / {playerPoints(p)} pts</span>
                  </p>
                </div>
                <button onClick={() => setEditingId(p.id)} className="text-xs font-semibold text-pitch">Edit</button>
                <button onClick={() => removePlayer(p)} className="text-xs font-semibold text-red-600">Delete</button>
              </div>
            ))}
            {squad.length === 0 && <p className="p-3 text-sm text-ink/50">No players for {school.name} yet.</p>}
          </div>

          {editing ? (
            <PlayerForm key={editing.id} initial={{ ...emptyPlayer, ...editing }} editing onSave={updatePlayer} onCancel={() => setEditingId(null)} />
          ) : (
            <PlayerForm key={'new-' + schoolId} initial={emptyPlayer} onSave={addPlayer} />
          )}
        </div>
      )}
    </section>
  )
}
