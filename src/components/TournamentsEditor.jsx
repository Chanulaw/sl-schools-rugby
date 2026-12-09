import { useState } from 'react'
import {
  getAgeGroups, saveAgeGroups, getTournaments, saveTournaments,
  getDivisions, getMatches, deleteTournament, TOURNAMENT_TYPES,
} from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'

function AgeGroupsEditor() {
  const ageGroups = useLiveData(getAgeGroups)
  const tournaments = useLiveData(getTournaments)
  const [name, setName] = useState('')

  function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    saveAgeGroups([...ageGroups, { id: 'a' + Date.now(), name: name.trim() }])
    setName('')
  }
  function rename(id, value) {
    saveAgeGroups(ageGroups.map((a) => (a.id === id ? { ...a, name: value } : a)))
  }
  function move(index, dir) {
    const next = [...ageGroups]
    const j = index + dir
    if (j < 0 || j >= next.length) return
    ;[next[index], next[j]] = [next[j], next[index]]
    saveAgeGroups(next)
  }
  function remove(a) {
    const used = tournaments.filter((t) => t.ageGroup === a.id).length
    if (used) {
      window.alert(`"${a.name}" is used by ${used} tournament(s). Move or delete those first.`)
      return
    }
    if (window.confirm(`Delete age group "${a.name}"?`)) {
      saveAgeGroups(ageGroups.filter((x) => x.id !== a.id))
    }
  }

  return (
    <section className="mb-14">
      <h2 className="font-display text-2xl mb-1">AGE GROUPS</h2>
      <p className="text-sm text-ink/60 mb-4">The order here is the order shown on the site.</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {ageGroups.map((a, i) => (
          <div key={a.id} className="flex items-center gap-1 border border-ink/15 rounded-full pl-3 pr-1 py-1 text-sm bg-white">
            <input
              value={a.name}
              onChange={(e) => rename(a.id, e.target.value)}
              className="w-24 bg-transparent outline-none font-semibold"
            />
            <span className="text-xs text-ink/40 mr-1">
              {tournaments.filter((t) => t.ageGroup === a.id).length}
            </span>
            <button onClick={() => move(i, -1)} className="px-1 text-ink/40 hover:text-ink" title="Move left">‹</button>
            <button onClick={() => move(i, 1)} className="px-1 text-ink/40 hover:text-ink" title="Move right">›</button>
            <button onClick={() => remove(a)} className="px-1.5 text-red-600 hover:bg-red-50 rounded-full" title="Delete">×</button>
          </div>
        ))}
      </div>
      <form onSubmit={add} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New age group, e.g. Under 15"
          className="border rounded px-3 py-1.5 text-sm flex-1 md:flex-none md:w-72"
        />
        <button className="text-sm font-semibold bg-gold text-ink px-3 py-1.5 rounded">+ Add age group</button>
      </form>
    </section>
  )
}

const emptyTournament = { name: '', season: String(new Date().getFullYear()), ageGroup: '', type: 'league' }

function TournamentsList() {
  const ageGroups = useLiveData(getAgeGroups)
  const tournaments = useLiveData(getTournaments)
  const divisions = useLiveData(getDivisions)
  const matches = useLiveData(getMatches)
  const [form, setForm] = useState(emptyTournament)

  function add(e) {
    e.preventDefault()
    const ageGroup = form.ageGroup || ageGroups[0]?.id
    if (!form.name.trim() || !ageGroup) return
    saveTournaments([
      ...tournaments,
      { ...form, ageGroup, name: form.name.trim(), season: form.season.trim(), id: 'tr' + Date.now() },
    ])
    setForm({ ...emptyTournament, ageGroup: form.ageGroup, season: form.season })
  }
  function update(id, patch) {
    saveTournaments(tournaments.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }
  function remove(t) {
    const d = divisions.filter((x) => x.tournamentId === t.id).length
    const m = matches.filter((x) => x.tournamentId === t.id).length
    const msg = `Delete "${t.name} ${t.season}"?\n\nThis also deletes its ${d} division(s) with their teams and players, and ${m} match(es). This can't be undone.`
    if (window.confirm(msg)) deleteTournament(t.id)
  }

  const input = 'border rounded px-2 py-1 w-full'

  return (
    <section className="mb-14">
      <h2 className="font-display text-2xl mb-4">TOURNAMENTS</h2>

      <form onSubmit={add} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end text-sm bg-gold/10 rounded-lg p-3 mb-6">
        <label className="col-span-2">
          <span className="block text-xs text-ink/60 mb-1">Tournament name *</span>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Singer League" className={input} />
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Age group</span>
          <select value={form.ageGroup || ageGroups[0]?.id || ''} onChange={(e) => setForm({ ...form, ageGroup: e.target.value })} className={input}>
            {ageGroups.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Type</span>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={input}>
            {TOURNAMENT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-xs text-ink/60 mb-1">Season</span>
          <input value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} className={input} />
        </label>
        <button className="bg-pitch text-cream font-semibold px-3 py-1.5 rounded">+ Create</button>
      </form>

      <div className="space-y-2">
        {tournaments.map((t) => (
          <div key={t.id} className="border border-ink/10 rounded-lg p-3 grid grid-cols-2 md:grid-cols-7 gap-2 items-center text-sm">
            <input value={t.name} onChange={(e) => update(t.id, { name: e.target.value })} className={`${input} col-span-2 font-semibold`} />
            <select value={t.ageGroup} onChange={(e) => update(t.id, { ageGroup: e.target.value })} className={input}>
              {ageGroups.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={t.type} onChange={(e) => update(t.id, { type: e.target.value })} className={input}>
              {TOURNAMENT_TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
            <input value={t.season} onChange={(e) => update(t.id, { season: e.target.value })} className={input} />
            <span className="text-xs text-ink/50">
              {divisions.filter((d) => d.tournamentId === t.id).length} div · {matches.filter((m) => m.tournamentId === t.id).length} matches
            </span>
            <button onClick={() => remove(t)} className="text-red-600 text-xs font-semibold justify-self-end">Delete</button>
          </div>
        ))}
        {tournaments.length === 0 && <p className="text-sm text-ink/50">No tournaments yet.</p>}
      </div>
    </section>
  )
}

export default function TournamentsEditor() {
  return (
    <>
      <AgeGroupsEditor />
      <TournamentsList />
    </>
  )
}
