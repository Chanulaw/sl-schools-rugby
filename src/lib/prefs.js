import { useEffect, useState } from 'react'

const THEME_KEY = 'rugby_theme'
const FAV_KEY = 'rugby_favorites'
const PREF_EVENT = 'rugby-prefs-changed'

export function getTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {}
  return 'light'
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function setTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {}
  applyTheme(theme)
  window.dispatchEvent(new Event(PREF_EVENT))
}

export function useTheme() {
  const [theme, setLocal] = useState(getTheme)

  useEffect(() => {
    applyTheme(theme)
    const sync = () => setLocal(getTheme())
    window.addEventListener(PREF_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PREF_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [theme])

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')
  return { theme, isDark: theme === 'dark', toggleTheme }
}

export function getFavorites() {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function toggleFavorite(schoolId) {
  const current = getFavorites()
  const next = current.includes(schoolId)
    ? current.filter((id) => id !== schoolId)
    : [...current, schoolId]
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(next))
  } catch {}
  window.dispatchEvent(new Event(PREF_EVENT))
  return next
}

export function useFavorites() {
  const [favorites, setFavs] = useState(getFavorites)

  useEffect(() => {
    const sync = () => setFavs(getFavorites())
    window.addEventListener(PREF_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PREF_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  return {
    favorites,
    isFavorite: (id) => favorites.includes(id),
    toggleFavorite,
  }
}

// Apply saved theme immediately on module load
applyTheme(getTheme())
