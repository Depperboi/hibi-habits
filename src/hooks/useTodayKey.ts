import { useEffect, useState } from 'react'
import type { DateKey } from '../types/habit'
import { getLocalDateKey, msUntilNextLocalMidnight } from '../utils/date'

/**
 * Returns the current local YYYY-MM-DD date key and keeps it updated across
 * screen sleep, tab resumes, and local midnight rollovers.
 */
export function useTodayKey(): DateKey {
  const [todayKey, setTodayKey] = useState<DateKey>(() => getLocalDateKey())

  useEffect(() => {
    let midnightTimeout: number | null = null

    const syncDate = () => {
      const latest = getLocalDateKey()
      setTodayKey((prev) => (prev === latest ? prev : latest))
    }

    const scheduleMidnight = () => {
      if (midnightTimeout !== null) {
        window.clearTimeout(midnightTimeout)
      }
      midnightTimeout = window.setTimeout(() => {
        syncDate()
        scheduleMidnight()
      }, msUntilNextLocalMidnight())
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncDate()
        scheduleMidnight()
      }
    }

    scheduleMidnight()
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)
    window.addEventListener('focus', handleVisibilityOrFocus)
    window.addEventListener('pageshow', handleVisibilityOrFocus)

    return () => {
      if (midnightTimeout !== null) {
        window.clearTimeout(midnightTimeout)
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      window.removeEventListener('pageshow', handleVisibilityOrFocus)
    }
  }, [])

  return todayKey
}
