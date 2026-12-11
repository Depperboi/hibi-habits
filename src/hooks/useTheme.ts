import { useCallback, useEffect, useState } from 'react'
import type { ThemeMode } from '../types/app'
import { STORAGE_KEYS, readStorageString, writeStorageString } from '../utils/storage'

function resolveInitialTheme(): ThemeMode {
  const saved = readStorageString(STORAGE_KEYS.theme)
  if (saved === 'dark' || saved === 'light') {
    return saved
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme)

  useEffect(() => {
    const isDark = theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    writeStorageString(STORAGE_KEYS.theme, theme)

    const themeColor = isDark ? '#0F1412' : '#F6F8F6'
    const metas = document.querySelectorAll('meta[name="theme-color"]')
    metas.forEach((meta) => {
      meta.setAttribute('content', themeColor)
    })
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  return { theme, toggleTheme }
}
