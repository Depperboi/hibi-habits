import { useCallback, useEffect, useState } from 'react'
import { BackupRestoreModal } from './components/BackupRestoreModal'
import { BottomNav } from './components/BottomNav'
import { ThemePickerModal } from './components/ThemePickerModal'
import { TimerCompleteToast } from './components/TimerCompleteToast'
import { TodaySummaryModal } from './components/TodaySummaryModal'
import { TopAppBar } from './components/TopAppBar'
import { UpdateBanner } from './components/UpdateBanner'
import { DrawingView } from './features/drawing/DrawingView'
import { JapaneseView } from './features/japanese/JapaneseView'
import { JournalingView } from './features/journaling/JournalingView'
import { ReadingView } from './features/reading/ReadingView'
import { VoiceView } from './features/voice/VoiceView'
import {
  refreshAllTimerStatusesFromClock,
  useTimerStatuses,
} from './hooks/timerStatusStore'
import { useGlobalTimerWatcher } from './hooks/useGlobalTimerWatcher'
import { useTheme } from './hooks/useTheme'
import { useTodayKey } from './hooks/useTodayKey'
import type { ColorPalette, TabId, ThemeMode } from './types/app'
import { STORAGE_KEYS, readStorageString, writeStorageString } from './utils/storage'

function loadInitialTab(): TabId {
  const saved = readStorageString(STORAGE_KEYS.activeTab)
  if (
    saved === 'japanese' ||
    saved === 'reading' ||
    saved === 'drawing' ||
    saved === 'journaling' ||
    saved === 'voice'
  ) {
    return saved
  }
  return 'japanese'
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>(loadInitialTab)
  const [backupModalOpen, setBackupModalOpen] = useState(false)
  const [themePickerOpen, setThemePickerOpen] = useState(false)
  const [todaySummaryOpen, setTodaySummaryOpen] = useState(false)
  const [dataRevision, setDataRevision] = useState(0)
  const todayKey = useTodayKey()
  const { theme, setTheme, toggleTheme, palette, setPalette, applyThemeSettings } = useTheme()
  const timerStatuses = useTimerStatuses()
  useGlobalTimerWatcher(timerStatuses)

  const handleSelectTab = useCallback((tab: TabId) => {
    setActiveTab(tab)
    writeStorageString(STORAGE_KEYS.activeTab, tab)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const handleOpenBackup = useCallback(() => setBackupModalOpen(true), [])
  const handleCloseBackup = useCallback(() => setBackupModalOpen(false), [])
  const handleOpenThemePicker = useCallback(() => setThemePickerOpen(true), [])
  const handleCloseThemePicker = useCallback(() => setThemePickerOpen(false), [])
  const handleOpenTodaySummary = useCallback(() => setTodaySummaryOpen(true), [])
  const handleCloseTodaySummary = useCallback(() => setTodaySummaryOpen(false), [])

  const handleBackupRestored = useCallback(
    (restoredTheme: ThemeMode | null, restoredPalette: ColorPalette | null) => {
      applyThemeSettings(restoredTheme, restoredPalette)
      refreshAllTimerStatusesFromClock()
      setDataRevision((n) => n + 1)
    },
    [applyThemeSettings],
  )

  // Keep navigation badges accurate if a countdown on an inactive tab finished while asleep.
  useEffect(() => {
    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        refreshAllTimerStatusesFromClock()
      }
    }
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', handleWake)
    window.addEventListener('pageshow', handleWake)
    return () => {
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('focus', handleWake)
      window.removeEventListener('pageshow', handleWake)
    }
  }, [])

  return (
    <div className="min-h-[100dvh] bg-surface text-on-surface">
      <TopAppBar
        activeTab={activeTab}
        todayKey={todayKey}
        theme={theme}
        palette={palette}
        timerStatuses={timerStatuses}
        onToggleTheme={toggleTheme}
        onOpenThemePicker={handleOpenThemePicker}
        onOpenBackup={handleOpenBackup}
        onOpenTodaySummary={handleOpenTodaySummary}
        onSelectTab={handleSelectTab}
      />

      <TimerCompleteToast activeTab={activeTab} onSelectTab={handleSelectTab} />

      <main key={dataRevision} className="mx-auto w-full max-w-lg px-4 pb-28 pt-4">
        {activeTab === 'japanese' && <JapaneseView todayKey={todayKey} />}
        {activeTab === 'reading' && <ReadingView todayKey={todayKey} />}
        {activeTab === 'drawing' && (
          <DrawingView
            todayKey={todayKey}
            drawingTimerStatus={timerStatuses.drawing}
          />
        )}
        {activeTab === 'journaling' && <JournalingView todayKey={todayKey} />}
        {activeTab === 'voice' && <VoiceView todayKey={todayKey} />}
      </main>

      <UpdateBanner />

      <BottomNav
        activeTab={activeTab}
        timerStatuses={timerStatuses}
        onSelectTab={handleSelectTab}
      />

      {todaySummaryOpen && (
        <TodaySummaryModal
          todayKey={todayKey}
          onSelectTab={handleSelectTab}
          onClose={handleCloseTodaySummary}
        />
      )}

      {themePickerOpen && (
        <ThemePickerModal
          theme={theme}
          palette={palette}
          onSelectTheme={setTheme}
          onSelectPalette={setPalette}
          onClose={handleCloseThemePicker}
        />
      )}

      {backupModalOpen && (
        <BackupRestoreModal
          todayKey={todayKey}
          onClose={handleCloseBackup}
          onRestored={handleBackupRestored}
        />
      )}
    </div>
  )
}

export default App
