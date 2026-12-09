import { useState } from 'react'
import { getNews, saveNews, useSyncStatus, refreshFromSupabase } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'
import { login, logout, useAdminAuth } from '../lib/auth.js'
import TournamentsEditor from '../components/TournamentsEditor.jsx'
import MatchesEditor from '../components/MatchesEditor.jsx'
import StandingsEditor from '../components/StandingsEditor.jsx'
import PlayersEditor from '../components/PlayersEditor.jsx'
import ImportExportEditor from '../components/ImportExportEditor.jsx'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter both email and password.')
      return
    }
    setSubmitting(true)
    setError('')
    const res = await login(email, password)
    setSubmitting(false)
    if (!res.ok) setError(res.error || 'Sign-in failed.')
  }

  return (
    <div className="max-w-sm mx-auto px-5 py-24">
      <h1 className="font-display text-3xl mb-2">ADMIN LOGIN</h1>
      <p className="text-xs text-ink/60 mb-5">
        Sign in with your Supabase admin email and password.
      </p>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError('') }}
          placeholder="Admin email"
          className="w-full border border-ink/20 rounded px-3 py-2"
        />
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError('') }}
          placeholder="Password"
          className="w-full border border-ink/20 rounded px-3 py-2"
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button
          disabled={submitting}
          className="bg-pitch text-cream font-semibold px-4 py-2 rounded w-full disabled:opacity-50"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

function NewsEditor() {
  const news = useLiveData(getNews)

  function update(id, patch) {
    saveNews(news.map((n) => (n.id === id ? { ...n, ...patch } : n)))
  }
  function addArticle() {
    saveNews([
      { id: 'n' + Date.now(), title: 'New headline', summary: 'Summary...', date: new Date().toISOString().slice(0, 10) },
      ...news,
    ])
  }
  function removeArticle(id) {
    saveNews(news.filter((n) => n.id !== id))
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-2xl">NEWS</h2>
        <button onClick={addArticle} className="text-sm font-semibold bg-gold text-ink px-3 py-1.5 rounded">
          + Add article
        </button>
      </div>
      <div className="space-y-3">
        {news.map((n) => (
          <div key={n.id} className="border border-ink/10 rounded-lg p-4 space-y-2 text-sm">
            <input value={n.title} onChange={(e) => update(n.id, { title: e.target.value })} className="border rounded px-2 py-1 w-full font-semibold" />
            <textarea value={n.summary} onChange={(e) => update(n.id, { summary: e.target.value })} className="border rounded px-2 py-1 w-full" rows={2} />
            <div className="flex items-center justify-between">
              <input type="date" value={n.date} onChange={(e) => update(n.id, { date: e.target.value })} className="border rounded px-2 py-1" />
              <button onClick={() => removeArticle(n.id)} className="text-red-600 text-xs font-semibold">
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const TABS = [
  { id: 'tournaments', label: 'Age Groups & Tournaments' },
  { id: 'matches', label: 'Matches & Live Scores' },
  { id: 'standings', label: 'Teams & Standings' },
  { id: 'players', label: 'Players' },
  { id: 'news', label: 'News' },
  { id: 'data', label: 'Live Sync & Import/Export' },
]

export default function Admin() {
  const { loggedIn, loading, email } = useAdminAuth()
  const sync = useSyncStatus()
  const [tab, setTab] = useState('tournaments')

  if (loading) {
    return <div className="max-w-sm mx-auto px-5 py-24 text-center text-sm text-ink/60">Checking session…</div>
  }
  if (!loggedIn) return <Login />

  return (
    <div className="max-w-4xl mx-auto px-5 py-16">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl mb-1">ADMIN</h1>
          <p className="text-xs text-ink/60">
            Signed in as <strong>{email}</strong> ·{' '}
            {sync.state === 'saving' && <span className="text-gold font-semibold">Saving to Supabase…</span>}
            {sync.state === 'saved' && <span className="text-pitch font-semibold">Synced to Supabase</span>}
            {sync.state === 'loading' && <span>Loading database…</span>}
            {sync.state === 'error' && (
              <span className="text-red-600 font-semibold">
                Sync error: {sync.error}{' '}
                <button type="button" onClick={refreshFromSupabase} className="underline ml-1">
                  Reload
                </button>
              </span>
            )}
          </p>
        </div>
        <button onClick={logout} className="text-sm font-semibold border border-ink/20 px-3 py-1.5 rounded hover:bg-ink/5">
          Log out
        </button>
      </div>
      <p className="text-ink/60 mt-2 mb-8 text-sm">Changes here sync live to all visitors.</p>

      <div className="flex flex-wrap gap-1 border-b border-ink/10 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-semibold -mb-px border-b-2 transition-colors ${
              tab === t.id ? 'border-gold text-ink' : 'border-transparent text-ink/50 hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tournaments' && <TournamentsEditor />}
      {tab === 'matches' && <MatchesEditor />}
      {tab === 'standings' && <StandingsEditor />}
      {tab === 'players' && <PlayersEditor />}
      {tab === 'news' && <NewsEditor />}
      {tab === 'data' && <ImportExportEditor />}
    </div>
  )
}
