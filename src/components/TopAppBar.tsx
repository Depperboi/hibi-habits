import { memo } from 'react'
import type { TimerStatusMap } from '../hooks/timerStatusStore'
import type { ColorPalette, TabId, ThemeMode, TimedHabitId } from '../types/app'
import type { DateKey } from '../types/habit'
import { formatHeaderDate } from '../utils/date'
import { BackupIcon, MoonIcon, SunIcon, TimerIcon, TransFlagSwatchIcon } from './Icons'

const SECTION_TITLES: Record<TabId, string> = {
  japanese: 'Japanese Study',
  reading: 'Reading',
  drawing: 'Drawing',
  journaling: 'Journaling',
  voice: 'Voice Training',
}

const TIMED_LABELS: Record<TimedHabitId, string> = {
  japanese: 'Japanese',
  reading: 'Reading',
  drawing: 'Drawing',
  voice: 'Voice',
}

interface TopAppBarProps {
  activeTab: TabId
  todayKey: DateKey
  theme: ThemeMode
  palette: ColorPalette
  timerStatuses: TimerStatusMap
  onToggleTheme: () => void
  onTogglePalette: () => void
  onOpenBackup: () => void
  onSelectTab: (tab: TabId) => void
}

export const TopAppBar = memo(function TopAppBar({
  activeTab,
  todayKey,
  theme,
  palette,
  timerStatuses,
  onToggleTheme,
  onTogglePalette,
  onOpenBackup,
  onSelectTab,
}: TopAppBarProps) {
  const otherActiveTimer = (['japanese', 'reading', 'drawing', 'voice'] as TimedHabitId[]).find(
    (id) =>
      id !== activeTab &&
      (timerStatuses[id] === 'running' || timerStatuses[id] === 'completed'),
  )

  const isTrans = palette === 'trans'

  return (
    <header
      className={`sticky top-0 z-20 bg-surface safe-pt ${
        isTrans ? '' : 'border-b border-outline-variant/40'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-semibold leading-tight tracking-tight text-on-surface sm:text-[21px]">
            {SECTION_TITLES[activeTab]}
          </h1>
          <p className="text-xs font-medium text-on-surface-variant">
            {formatHeaderDate(todayKey)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {otherActiveTimer && (
            <button
              id="top-active-timer-jump"
              type="button"
              onClick={() => onSelectTab(otherActiveTimer)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-tertiary-container px-2.5 text-xs font-medium text-on-tertiary-container active:opacity-85"
              aria-label={`Jump to ${TIMED_LABELS[otherActiveTimer]} timer`}
            >
              <TimerIcon size={14} />
              <span>
                {TIMED_LABELS[otherActiveTimer]}
                {timerStatuses[otherActiveTimer] === 'completed' ? ' • Done' : ' • Live'}
              </span>
            </button>
          )}

          <button
            id="backup-modal-button"
            type="button"
            onClick={onOpenBackup}
            aria-label="Backup and restore data"
            title="Backup & Restore"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-on-surface-variant active:bg-surface-high"
          >
            <BackupIcon size={19} />
          </button>

          <button
            id="palette-toggle-button"
            type="button"
            onClick={onTogglePalette}
            aria-pressed={isTrans}
            aria-label={
              isTrans ? 'Switch to default Sage color theme' : 'Switch to Trans Flag color theme'
            }
            title={isTrans ? 'Trans Flag theme (tap for Sage)' : 'Switch to Trans Flag theme'}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full active:bg-surface-high ${
              isTrans
                ? 'bg-primary-container/80 text-on-primary-container ring-1 ring-primary/40'
                : 'bg-surface-low text-on-surface-variant'
            }`}
          >
            <TransFlagSwatchIcon size={19} />
          </button>

          <button
            id="theme-toggle-button"
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-on-surface-variant active:bg-surface-high"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={19} /> : <MoonIcon size={19} />}
          </button>
        </div>
      </div>

      {isTrans && <div className="trans-accent-ribbon h-[2.5px] w-full" aria-hidden="true" />}
    </header>
  )
})
