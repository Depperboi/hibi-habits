import { sanitizeKotobashiState } from '../features/japanese/kotobashi/useKotobashiState'
import type { KotobashiPersistedState } from '../features/japanese/kotobashi/types'
import {
  readDailyGoals,
  sanitizeDailyGoals,
  writeDailyGoals,
  type DailyGoalMap,
} from '../hooks/useDailyGoals'
import type { ColorPalette, ThemeMode } from '../types/app'
import type { DateKey, DrawingHabitData, SessionEntry } from '../types/habit'
import { isValidPalette } from './palettes'
import {
  STORAGE_KEYS,
  readStorageJson,
  readStorageString,
  sanitizeDateKeyList,
  sanitizeDrawingData,
  sanitizeSessions,
  writeStorageJson,
  writeStorageString,
} from './storage'

export interface HibiBackupSummary {
  japaneseSessions: number
  readingSessions: number
  voiceSessions: number
  drawingDays: number
  drawingSessions: number
  journalingDays: number
  kotobashiCards: number
  kotobashiMastered: number
}

export interface HibiFullBackupData {
  japaneseSessions: SessionEntry[]
  readingSessions: SessionEntry[]
  voiceSessions: SessionEntry[]
  drawingData: DrawingHabitData
  journalingCheckIns: DateKey[]
  kotobashiState: KotobashiPersistedState | null
  dailyGoals: DailyGoalMap
  theme: ThemeMode | null
  palette: ColorPalette | null
  japaneseSubTab: 'study' | 'kotobashi' | null
}

export interface HibiFullBackupPayload {
  app: 'hibi-habits'
  version: 1
  exportedAt: string
  data: HibiFullBackupData
}

export type ParsedHibiBackup =
  | {
      kind: 'full'
      exportedAt: string | null
      summary: HibiBackupSummary
      payload: HibiFullBackupPayload
    }
  | {
      kind: 'kotobashi-only'
      exportedAt: string | null
      summary: HibiBackupSummary
      kotobashiState: KotobashiPersistedState
    }

function summarizeData(data: HibiFullBackupData): HibiBackupSummary {
  const kotobashiEntries = data.kotobashiState ? Object.values(data.kotobashiState.srs) : []
  let kotobashiMastered = 0
  for (const rec of kotobashiEntries) {
    if (rec.mastered) kotobashiMastered++
  }

  return {
    japaneseSessions: data.japaneseSessions.length,
    readingSessions: data.readingSessions.length,
    voiceSessions: data.voiceSessions.length,
    drawingDays: data.drawingData.checkIns.length,
    drawingSessions: data.drawingData.sessions.length,
    journalingDays: data.journalingCheckIns.length,
    kotobashiCards: kotobashiEntries.length,
    kotobashiMastered,
  }
}

export function buildCurrentHibiBackup(todayKey: DateKey): HibiFullBackupPayload {
  const rawKotobashi = readStorageJson<unknown>(STORAGE_KEYS.kotobashiState, null)
  const kotobashiState =
    rawKotobashi !== null ? sanitizeKotobashiState(rawKotobashi, todayKey) : null
  const rawTheme = readStorageString(STORAGE_KEYS.theme)
  const rawPalette = readStorageString(STORAGE_KEYS.palette)
  const rawSubTab = readStorageString(STORAGE_KEYS.japaneseSubTab)

  const data: HibiFullBackupData = {
    japaneseSessions: sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.japaneseSessions, [])),
    readingSessions: sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.readingSessions, [])),
    voiceSessions: sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.voiceSessions, [])),
    drawingData: sanitizeDrawingData(readStorageJson<unknown>(STORAGE_KEYS.drawingData, null)),
    journalingCheckIns: sanitizeDateKeyList(
      readStorageJson<unknown>(STORAGE_KEYS.journalingCheckIns, []),
    ),
    kotobashiState,
    dailyGoals: readDailyGoals(),
    theme: rawTheme === 'dark' || rawTheme === 'light' ? rawTheme : null,
    palette: isValidPalette(rawPalette) ? rawPalette : null,
    japaneseSubTab: rawSubTab === 'kotobashi' || rawSubTab === 'study' ? rawSubTab : null,
  }

  return {
    app: 'hibi-habits',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  }
}

export function summarizeCurrentHibiData(todayKey: DateKey): HibiBackupSummary {
  return summarizeData(buildCurrentHibiBackup(todayKey).data)
}

export function parseHibiBackupFile(raw: unknown, todayKey: DateKey): ParsedHibiBackup | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const exportedAt = typeof obj.exportedAt === 'string' ? obj.exportedAt : null

  // Full Hibi backup shape
  if (obj.app === 'hibi-habits' && obj.data && typeof obj.data === 'object') {
    const d = obj.data as Record<string, unknown>
    const kotobashiState =
      d.kotobashiState && typeof d.kotobashiState === 'object'
        ? sanitizeKotobashiState(d.kotobashiState, todayKey)
        : null

    const cleanData: HibiFullBackupData = {
      japaneseSessions: sanitizeSessions(d.japaneseSessions),
      readingSessions: sanitizeSessions(d.readingSessions),
      voiceSessions: sanitizeSessions(d.voiceSessions),
      drawingData: sanitizeDrawingData(d.drawingData),
      journalingCheckIns: sanitizeDateKeyList(d.journalingCheckIns),
      kotobashiState,
      dailyGoals: sanitizeDailyGoals(d.dailyGoals),
      theme: d.theme === 'dark' || d.theme === 'light' ? d.theme : null,
      palette: isValidPalette(d.palette) ? d.palette : null,
      japaneseSubTab:
        d.japaneseSubTab === 'kotobashi' || d.japaneseSubTab === 'study'
          ? d.japaneseSubTab
          : null,
    }

    return {
      kind: 'full',
      exportedAt,
      summary: summarizeData(cleanData),
      payload: {
        app: 'hibi-habits',
        version: 1,
        exportedAt: exportedAt ?? new Date().toISOString(),
        data: cleanData,
      },
    }
  }

  // Graceful fallback: Kotobashi-only SRS backup file
  if (obj.srs && typeof obj.srs === 'object') {
    const kotobashiState = sanitizeKotobashiState(obj, todayKey)
    const entries = Object.values(kotobashiState.srs)
    let mastered = 0
    for (const rec of entries) {
      if (rec.mastered) mastered++
    }
    return {
      kind: 'kotobashi-only',
      exportedAt,
      summary: {
        japaneseSessions: 0,
        readingSessions: 0,
        voiceSessions: 0,
        drawingDays: 0,
        drawingSessions: 0,
        journalingDays: 0,
        kotobashiCards: entries.length,
        kotobashiMastered: mastered,
      },
      kotobashiState,
    }
  }

  return null
}

export function applyParsedHibiBackup(parsed: ParsedHibiBackup): {
  theme: ThemeMode | null
  palette: ColorPalette | null
} {
  if (parsed.kind === 'kotobashi-only') {
    writeStorageJson(STORAGE_KEYS.kotobashiState, parsed.kotobashiState)
    return { theme: null, palette: null }
  }

  const { data } = parsed.payload
  writeStorageJson(STORAGE_KEYS.japaneseSessions, data.japaneseSessions)
  writeStorageJson(STORAGE_KEYS.readingSessions, data.readingSessions)
  writeStorageJson(STORAGE_KEYS.voiceSessions, data.voiceSessions)
  writeStorageJson(STORAGE_KEYS.drawingData, data.drawingData)
  writeStorageJson(STORAGE_KEYS.journalingCheckIns, data.journalingCheckIns)
  writeDailyGoals(data.dailyGoals)

  if (data.kotobashiState) {
    writeStorageJson(STORAGE_KEYS.kotobashiState, data.kotobashiState)
  } else {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.kotobashiState)
    } catch {
      // Ignore storage errors gracefully.
    }
  }

  if (data.theme) {
    writeStorageString(STORAGE_KEYS.theme, data.theme)
  }
  if (data.palette) {
    writeStorageString(STORAGE_KEYS.palette, data.palette)
  }
  if (data.japaneseSubTab) {
    writeStorageString(STORAGE_KEYS.japaneseSubTab, data.japaneseSubTab)
  }

  return {
    theme: data.theme,
    palette: data.palette,
  }
}

export function downloadHibiBackupFile(payload: HibiFullBackupPayload, todayKey: DateKey): string {
  const filename = `hibi-backup-${todayKey}.json`
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}
