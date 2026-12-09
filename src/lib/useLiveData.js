import { useEffect, useState } from 'react'
import { DATA_EVENT } from './store.js'

// A small custom hook: call it with a "getter" function (like getTeams)
// and it returns the current data, automatically refreshing whenever the
// admin page saves a change. This is what makes the site feel "live"
// without a real backend.
export function useLiveData(getter) {
  const [data, setData] = useState(getter)

  useEffect(() => {
    const refresh = () => setData(getter())
    window.addEventListener(DATA_EVENT, refresh)
    window.addEventListener('storage', refresh) // updates across browser tabs
    return () => {
      window.removeEventListener(DATA_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [getter])

  return data
}
