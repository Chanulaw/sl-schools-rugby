import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase.js'

const AUTH_EVENT = 'sl-rugby-auth-change'

let currentUser = null
let authReady = !isSupabaseConfigured

if (isSupabaseConfigured) {
  supabase.auth.getSession().then(({ data }) => {
    currentUser = data?.session?.user ?? null
    authReady = true
    window.dispatchEvent(new Event(AUTH_EVENT))
  })

  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user ?? null
    authReady = true
    window.dispatchEvent(new Event(AUTH_EVENT))
  })
}

export function isAdmin() {
  return Boolean(currentUser && !currentUser.is_anonymous && currentUser.app_metadata?.role === 'admin')
}

export async function login(email, password) {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured (.env missing).' }
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) {
    return { ok: false, error: error.message }
  }
  if (data.user?.app_metadata?.role !== 'admin') {
    await supabase.auth.signOut()
    currentUser = null
    window.dispatchEvent(new Event(AUTH_EVENT))
    return { ok: false, error: 'This account does not have admin privileges.' }
  }
  currentUser = data.user
  authReady = true
  window.dispatchEvent(new Event(AUTH_EVENT))
  return { ok: true, error: null }
}

export async function logout() {
  if (!isSupabaseConfigured) return
  await supabase.auth.signOut()
  currentUser = null
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function useAdminAuth() {
  const [state, setState] = useState(() => ({
    loggedIn: isAdmin(),
    loading: !authReady,
    email: currentUser?.email || '',
  }))

  useEffect(() => {
    const refresh = () =>
      setState({
        loggedIn: isAdmin(),
        loading: !authReady,
        email: currentUser?.email || '',
      })
    window.addEventListener(AUTH_EVENT, refresh)
    refresh()
    return () => window.removeEventListener(AUTH_EVENT, refresh)
  }, [])

  return state
}

// Convenience hook used by Navbar and Admin.
export function useIsAdmin() {
  return useAdminAuth().loggedIn
}
