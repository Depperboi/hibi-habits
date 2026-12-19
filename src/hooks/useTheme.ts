import { useCallback, useEffect, useState } from 'react'
import type { ColorPalette, ThemeMode } from '../types/app'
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

function resolveInitialPalette(): ColorPalette {
  const saved = readStorageString(STORAGE_KEYS.palette)
  return saved === 'trans' ? 'trans' : 'sage'
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme)
  const [palette, setPalette] = useState<ColorPalette>(resolveInitialPalette)

  useEffect(() => {
    const isDark = theme === 'dark'
    const isTrans = palette === 'trans'
    document.documentElement.classList.toggle('dark', isDark)
    if (isTrans) {
      document.documentElement.setAttribute('data-palette', 'trans')
    } else {
      document.documentElement.removeAttribute('data-palette')
    }
    writeStorageString(STORAGE_KEYS.theme, theme)
    writeStorageString(STORAGE_KEYS.palette, palette)

    const themeColor = isTrans
      ? isDark
        ? '#0F1217'
        : '#F8FAFD'
      : isDark
        ? '#0F1412'
        : '#F6F8F6'
    const metas = document.querySelectorAll('meta[name="theme-color"]')
    metas.forEach((meta) => {
      meta.setAttribute('content', themeColor)
    })
  }, [theme, palette])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const togglePalette = useCallback(() => {
    setPalette((prev) => (prev === 'trans' ? 'sage' : 'trans'))
  }, [])

  return { theme, toggleTheme, palette, togglePalette }
}
