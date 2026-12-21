import { useCallback, useEffect, useState } from 'react'
import type { ColorPalette, ThemeMode } from '../types/app'
import { getThemeColorHex, isValidPalette } from '../utils/palettes'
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
  return isValidPalette(saved) ? saved : 'sage'
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme)
  const [palette, setPalette] = useState<ColorPalette>(resolveInitialPalette)

  useEffect(() => {
    const isDark = theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    if (palette === 'sage') {
      document.documentElement.removeAttribute('data-palette')
    } else {
      document.documentElement.setAttribute('data-palette', palette)
    }
    writeStorageString(STORAGE_KEYS.theme, theme)
    writeStorageString(STORAGE_KEYS.palette, palette)

    const themeColor = getThemeColorHex(palette, theme)
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.remove()
    })
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = themeColor
    document.head.appendChild(meta)
  }, [theme, palette])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const applyThemeSettings = useCallback(
    (nextTheme: ThemeMode | null, nextPalette: ColorPalette | null) => {
      if (nextTheme) setTheme(nextTheme)
      if (nextPalette && isValidPalette(nextPalette)) setPalette(nextPalette)
    },
    [],
  )

  return {
    theme,
    setTheme,
    toggleTheme,
    palette,
    setPalette,
    applyThemeSettings,
  }
}
